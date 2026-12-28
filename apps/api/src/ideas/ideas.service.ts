import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Idea, Paginated, Project } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { assertCoherentDates } from '../common/validation/dates.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { TagsService } from '../tags/tags.service.js';
import type { TransformIdeaDto } from './dto/transform-idea.dto.js';
import type {
  CreateIdeaDto,
  ListIdeasQueryDto,
  UpdateIdeaDto,
} from './dto/idea.dto.js';
import { ideaInclude, mapIdea } from './ideas.mapper.js';

@Injectable()
export class IdeasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly tags: TagsService,
    private readonly projects: ProjectsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListIdeasQueryDto,
  ): Promise<Paginated<Idea>> {
    const where: Prisma.IdeaWhereInput = {
      userId,
      deletedAt: null,
      ...(query.status
        ? { status: query.status }
        : { status: { not: 'ARCHIVED' } }),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.tag
        ? { tags: { some: { tag: { name: query.tag.toLowerCase() } } } }
        : {}),
      ...(query.q
        ? {
            OR: ['title', 'description', 'notes'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const orderBy: Prisma.IdeaOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { title: 'asc' }
          : { createdAt: 'desc' };
    const [ideas, total] = await this.prisma.$transaction([
      this.prisma.idea.findMany({
        where,
        include: ideaInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.idea.count({ where }),
    ]);

    return {
      items: ideas.map(mapIdea),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findOne(userId: string, id: string): Promise<Idea> {
    const idea = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
      include: ideaInclude,
    });
    if (!idea) {
      throw new NotFoundException('Idée introuvable.');
    }
    return mapIdea(idea);
  }

  async create(userId: string, dto: CreateIdeaDto): Promise<Idea> {
    await this.categories.assertOwned(userId, dto.categoryId);
    const id = await this.prisma.$transaction(async (transaction) => {
      const tagIds = await this.tags.resolve(userId, dto.tags, transaction);
      const idea = await transaction.idea.create({
        data: {
          userId,
          title: dto.title.trim(),
          description: dto.description ?? null,
          notes: dto.notes ?? null,
          categoryId: dto.categoryId ?? null,
          priority: dto.priority ?? 'MEDIUM',
          status: dto.status ?? 'NEW',
        },
      });
      if (tagIds.length > 0) {
        await transaction.ideaTag.createMany({
          data: tagIds.map((tagId) => ({ ideaId: idea.id, tagId })),
        });
      }
      return idea.id;
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'IDEA', id, 'idea.created', {
      title: result.title,
    });
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateIdeaDto,
    expectedVersion?: number,
  ): Promise<Idea> {
    const current = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
      select: { id: true, version: true, status: true },
    });
    if (!current) {
      throw new NotFoundException('Idée introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    if (current.status === 'TRANSFORMED' && dto.status) {
      throw new BadRequestException(
        'Une idée transformée conserve son lien avec le projet.',
      );
    }
    if (current.status === 'ARCHIVED' && dto.status) {
      throw new BadRequestException(
        "Restaurez l'idée avant de modifier son statut.",
      );
    }
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }

    const { tags: tagNames, ...scalar } = dto;
    if (Object.keys(scalar).length === 0 && tagNames === undefined) {
      throw new BadRequestException('Aucune modification fournie.');
    }
    await this.prisma.$transaction(async (transaction) => {
      await transaction.idea.update({
        where: { id, ...versionFilter(expectedVersion) },
        data: { ...scalar, version: { increment: 1 } },
      });
      if (tagNames !== undefined) {
        const tagIds = await this.tags.resolve(userId, tagNames, transaction);
        await transaction.ideaTag.deleteMany({ where: { ideaId: id } });
        if (tagIds.length > 0) {
          await transaction.ideaTag.createMany({
            data: tagIds.map((tagId) => ({ ideaId: id, tagId })),
          });
        }
      }
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'IDEA', id, 'idea.updated', {
      title: result.title,
    });
    return result;
  }

  async archive(userId: string, id: string): Promise<Idea> {
    const idea = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!idea) {
      throw new NotFoundException('Idée introuvable.');
    }
    if (idea.status !== 'ARCHIVED') {
      await this.prisma.idea.update({
        where: { id },
        data: {
          statusBeforeArchive: idea.status,
          status: 'ARCHIVED',
          archivedAt: new Date(),
          version: { increment: 1 },
        },
      });
    }
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'IDEA', id, 'idea.archived', {
      title: result.title,
    });
    return result;
  }

  async restore(userId: string, id: string): Promise<Idea> {
    const idea = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
      include: { transformedProject: { select: { id: true } } },
    });
    if (!idea) {
      throw new NotFoundException('Idée introuvable.');
    }
    if (idea.status !== 'ARCHIVED') {
      throw new BadRequestException("Cette idée n'est pas archivée.");
    }
    await this.prisma.idea.update({
      where: { id },
      data: {
        status:
          idea.statusBeforeArchive ??
          (idea.transformedProject ? 'TRANSFORMED' : 'NEW'),
        statusBeforeArchive: null,
        archivedAt: null,
        version: { increment: 1 },
      },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'IDEA', id, 'idea.restored', {
      title: result.title,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const idea = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!idea) {
      throw new NotFoundException('Idée introuvable.');
    }
    assertVersion(idea.version, expectedVersion);
    await this.prisma.idea.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date(),
        statusBeforeArchive:
          idea.status === 'ARCHIVED' ? idea.statusBeforeArchive : idea.status,
        status: 'ARCHIVED',
        version: { increment: 1 },
      },
    });
    await this.activities?.record(userId, 'IDEA', id, 'idea.deleted', {
      title: idea.title,
    });
  }

  async transform(
    userId: string,
    id: string,
    dto: TransformIdeaDto,
  ): Promise<Project> {
    const idea = await this.prisma.idea.findFirst({
      where: { id, userId, deletedAt: null },
      include: { tags: true, transformedProject: { select: { id: true } } },
    });
    if (!idea) {
      throw new NotFoundException('Idée introuvable.');
    }
    if (idea.transformedProject || idea.status === 'TRANSFORMED') {
      throw new ConflictException(
        'Cette idée a déjà été transformée en projet.',
      );
    }
    if (idea.status === 'ARCHIVED') {
      throw new BadRequestException(
        "Restaurez l'idée avant de la transformer.",
      );
    }

    const categoryId = dto.categoryId ?? idea.categoryId;
    await this.categories.assertOwned(userId, categoryId);
    assertCoherentDates(dto.startDate, dto.deadline);
    const projectId = await this.prisma.$transaction(async (transaction) => {
      const transitioned = await transaction.idea.updateMany({
        where: {
          id: idea.id,
          userId,
          status: { not: 'TRANSFORMED' },
          transformedProject: null,
        },
        data: { status: 'TRANSFORMED', version: { increment: 1 } },
      });
      if (transitioned.count !== 1) {
        throw new ConflictException(
          'Cette idée a déjà été transformée en projet.',
        );
      }
      const project = await transaction.project.create({
        data: {
          userId,
          originIdeaId: idea.id,
          categoryId,
          name: dto.name?.trim() || idea.title,
          description: dto.description ?? idea.description,
          objective: dto.objective ?? null,
          coverImageUrl: dto.coverImageUrl ?? null,
          priority: dto.priority ?? idea.priority,
          status: dto.status ?? 'TO_PLAN',
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          deadline: dto.deadline ? new Date(dto.deadline) : null,
          budget: dto.budget ?? null,
          technologies: dto.technologies ?? [],
        },
      });
      if (idea.tags.length > 0) {
        await transaction.projectTag.createMany({
          data: idea.tags.map((relation) => ({
            projectId: project.id,
            tagId: relation.tagId,
          })),
        });
      }
      await this.activities?.record(
        userId,
        'IDEA',
        idea.id,
        'idea.transformed',
        { title: idea.title, projectId: project.id },
        transaction,
      );
      return project.id;
    });
    return this.projects.findOne(userId, projectId);
  }
}

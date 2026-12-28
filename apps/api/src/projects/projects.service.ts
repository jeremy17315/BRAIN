import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Paginated, Project } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import {
  assertCoherentDates,
  toDateUpdate,
} from '../common/validation/dates.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TagsService } from '../tags/tags.service.js';
import type {
  CreateProjectDto,
  ListProjectsQueryDto,
  UpdateProjectDto,
} from './dto/project.dto.js';
import { mapProject, projectInclude } from './projects.mapper.js';

type ProgressCounts = { total: number; done: number };

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly tags: TagsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListProjectsQueryDto,
  ): Promise<Paginated<Project>> {
    const where: Prisma.ProjectWhereInput = {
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
            OR: ['name', 'description', 'objective'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const orderBy: Prisma.ProjectOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { name: 'asc' }
          : query.sort === 'deadline'
            ? { deadline: { sort: 'asc', nulls: 'last' } }
            : { createdAt: 'desc' };
    const [projects, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        include: projectInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.project.count({ where }),
    ]);
    const progress = await this.getProgressMap(
      userId,
      projects.map((project) => project.id),
    );

    return {
      items: projects.map((project) =>
        mapProject(project, progress.get(project.id) ?? { total: 0, done: 0 }),
      ),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async assertOwned(
    userId: string,
    projectId: string | null | undefined,
  ): Promise<void> {
    if (!projectId) {
      return;
    }
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!project) {
      throw new BadRequestException('Projet associé invalide ou inaccessible.');
    }
  }

  async assertManyOwned(userId: string, projectIds: string[]): Promise<void> {
    const ids = Array.from(new Set(projectIds));
    if (ids.length === 0) {
      return;
    }
    const count = await this.prisma.project.count({
      where: { id: { in: ids }, userId, deletedAt: null },
    });
    if (count !== ids.length) {
      throw new BadRequestException(
        'Un ou plusieurs projets associés sont invalides.',
      );
    }
  }

  async findOne(userId: string, id: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
      include: projectInclude,
    });
    if (!project) {
      throw new NotFoundException('Projet introuvable.');
    }
    const progress = await this.getProgressMap(userId, [id]);
    return mapProject(project, progress.get(id) ?? { total: 0, done: 0 });
  }

  async create(userId: string, dto: CreateProjectDto): Promise<Project> {
    await this.categories.assertOwned(userId, dto.categoryId);
    assertCoherentDates(dto.startDate, dto.deadline);
    const id = await this.prisma.$transaction(async (transaction) => {
      const tagIds = await this.tags.resolve(userId, dto.tags, transaction);
      const project = await transaction.project.create({
        data: {
          userId,
          name: dto.name.trim(),
          description: dto.description ?? null,
          objective: dto.objective ?? null,
          coverImageUrl: dto.coverImageUrl ?? null,
          categoryId: dto.categoryId ?? null,
          priority: dto.priority ?? 'MEDIUM',
          status: dto.status ?? 'TO_PLAN',
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          deadline: dto.deadline ? new Date(dto.deadline) : null,
          budget: dto.budget ?? null,
          technologies: dto.technologies ?? [],
        },
      });
      if (tagIds.length > 0) {
        await transaction.projectTag.createMany({
          data: tagIds.map((tagId) => ({ projectId: project.id, tagId })),
        });
      }
      return project.id;
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'PROJECT', id, 'project.created', {
      title: result.name,
    });
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateProjectDto,
    expectedVersion?: number,
  ): Promise<Project> {
    const current = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
      select: {
        id: true,
        version: true,
        status: true,
        startDate: true,
        deadline: true,
      },
    });
    if (!current) {
      throw new NotFoundException('Projet introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    if (current.status === 'ARCHIVED' && dto.status) {
      throw new BadRequestException(
        'Restaurez le projet avant de modifier son statut.',
      );
    }
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }
    assertCoherentDates(
      dto.startDate === undefined ? current.startDate : dto.startDate,
      dto.deadline === undefined ? current.deadline : dto.deadline,
    );
    const { tags: tagNames, ...scalar } = dto;
    if (Object.keys(scalar).length === 0 && tagNames === undefined) {
      throw new BadRequestException('Aucune modification fournie.');
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.project.update({
        where: { id, ...versionFilter(expectedVersion) },
        data: {
          ...scalar,
          startDate: toDateUpdate(dto.startDate),
          deadline: toDateUpdate(dto.deadline),
          version: { increment: 1 },
        },
      });
      if (tagNames !== undefined) {
        const tagIds = await this.tags.resolve(userId, tagNames, transaction);
        await transaction.projectTag.deleteMany({ where: { projectId: id } });
        if (tagIds.length > 0) {
          await transaction.projectTag.createMany({
            data: tagIds.map((tagId) => ({ projectId: id, tagId })),
          });
        }
      }
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'PROJECT', id, 'project.updated', {
      title: result.name,
    });
    return result;
  }

  async duplicate(userId: string, id: string): Promise<Project> {
    const source = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
      include: { tags: true },
    });
    if (!source) {
      throw new NotFoundException('Projet introuvable.');
    }
    const copyId = await this.prisma.$transaction(async (transaction) => {
      const copy = await transaction.project.create({
        data: {
          userId,
          name: `${source.name.slice(0, 190)} (copie)`,
          description: source.description,
          objective: source.objective,
          coverImageUrl: source.coverImageUrl,
          categoryId: source.categoryId,
          priority: source.priority,
          status: 'TO_PLAN',
          startDate: source.startDate,
          deadline: source.deadline,
          budget: source.budget,
          technologies: [...source.technologies],
        },
      });
      if (source.tags.length > 0) {
        await transaction.projectTag.createMany({
          data: source.tags.map((relation) => ({
            projectId: copy.id,
            tagId: relation.tagId,
          })),
        });
      }
      return copy.id;
    });
    const result = await this.findOne(userId, copyId);
    await this.activities?.record(
      userId,
      'PROJECT',
      copyId,
      'project.duplicated',
      {
        title: result.name,
        sourceProjectId: id,
      },
    );
    return result;
  }

  async archive(userId: string, id: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException('Projet introuvable.');
    }
    if (project.status !== 'ARCHIVED') {
      await this.prisma.project.update({
        where: { id },
        data: {
          statusBeforeArchive: project.status,
          status: 'ARCHIVED',
          archivedAt: new Date(),
          version: { increment: 1 },
        },
      });
    }
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'PROJECT', id, 'project.archived', {
      title: result.name,
    });
    return result;
  }

  async restore(userId: string, id: string): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException('Projet introuvable.');
    }
    if (project.status !== 'ARCHIVED') {
      throw new BadRequestException("Ce projet n'est pas archivé.");
    }
    await this.prisma.project.update({
      where: { id },
      data: {
        status: project.statusBeforeArchive ?? 'TO_PLAN',
        statusBeforeArchive: null,
        archivedAt: null,
        version: { increment: 1 },
      },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'PROJECT', id, 'project.restored', {
      title: result.name,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException('Projet introuvable.');
    }
    assertVersion(project.version, expectedVersion);
    await this.prisma.project.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date(),
        statusBeforeArchive:
          project.status === 'ARCHIVED'
            ? project.statusBeforeArchive
            : project.status,
        status: 'ARCHIVED',
        version: { increment: 1 },
      },
    });
    await this.activities?.record(userId, 'PROJECT', id, 'project.deleted', {
      title: project.name,
    });
  }

  private async getProgressMap(
    userId: string,
    projectIds: string[],
  ): Promise<Map<string, ProgressCounts>> {
    const result = new Map<string, ProgressCounts>();
    if (projectIds.length === 0) {
      return result;
    }
    const grouped = await this.prisma.task.groupBy({
      by: ['projectId', 'status'],
      where: { userId, projectId: { in: projectIds }, deletedAt: null },
      _count: { _all: true },
    });
    for (const row of grouped) {
      if (!row.projectId || row.status === 'CANCELLED') {
        continue;
      }
      const counts = result.get(row.projectId) ?? { total: 0, done: 0 };
      counts.total += row._count._all;
      if (row.status === 'DONE') {
        counts.done += row._count._all;
      }
      result.set(row.projectId, counts);
    }
    return result;
  }
}

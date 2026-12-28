import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Paginated, Resource } from '@brain/shared';
import { Prisma, ResourceType } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import type {
  CreateResourceDto,
  ListResourcesQueryDto,
  UpdateResourceDto,
} from './dto/resource.dto.js';
import { mapResource, resourceInclude } from './resources.mapper.js';

@Injectable()
export class ResourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly projects: ProjectsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListResourcesQueryDto,
  ): Promise<Paginated<Resource>> {
    const where: Prisma.ResourceWhereInput = {
      userId,
      deletedAt: null,
      archivedAt: query.archived ? { not: null } : null,
      ...(query.type ? { type: query.type } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.q
        ? {
            OR: ['title', 'description', 'url'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const orderBy: Prisma.ResourceOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { title: 'asc' }
          : query.sort === 'updated'
            ? { updatedAt: 'desc' }
            : { createdAt: 'desc' };
    const [resources, total] = await this.prisma.$transaction([
      this.prisma.resource.findMany({
        where,
        include: resourceInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.resource.count({ where }),
    ]);
    return {
      items: resources.map(mapResource),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findOne(userId: string, id: string): Promise<Resource> {
    const resource = await this.prisma.resource.findFirst({
      where: { id, userId, deletedAt: null },
      include: resourceInclude,
    });
    if (!resource) {
      throw new NotFoundException('Ressource introuvable.');
    }
    return mapResource(resource);
  }

  async create(userId: string, dto: CreateResourceDto): Promise<Resource> {
    this.assertUrlRequired(dto.type, dto.url);
    await this.categories.assertOwned(userId, dto.categoryId);
    await this.projects.assertOwned(userId, dto.projectId);
    const resource = await this.prisma.resource.create({
      data: {
        userId,
        type: dto.type,
        title: dto.title.trim(),
        description: dto.description ?? null,
        url: dto.url ?? null,
        categoryId: dto.categoryId ?? null,
        projectId: dto.projectId ?? null,
        metadata:
          dto.metadata === undefined
            ? Prisma.JsonNull
            : (dto.metadata as Prisma.InputJsonValue),
      },
    });
    const result = await this.findOne(userId, resource.id);
    await this.activities?.record(
      userId,
      'RESOURCE',
      resource.id,
      'resource.created',
      {
        title: result.title,
      },
    );
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateResourceDto,
    expectedVersion?: number,
  ): Promise<Resource> {
    const current = await this.prisma.resource.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!current) {
      throw new NotFoundException('Ressource introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    const type = dto.type ?? current.type;
    this.assertUrlRequired(type, dto.url === undefined ? current.url : dto.url);
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }
    // Un lien inchangé reste accepté même si le projet a été supprimé depuis.
    if (dto.projectId !== undefined && dto.projectId !== current.projectId) {
      await this.projects.assertOwned(userId, dto.projectId);
    }
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Aucune modification fournie.');
    }
    await this.prisma.resource.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        type: dto.type,
        title: dto.title?.trim(),
        description: dto.description,
        url: dto.url,
        categoryId: dto.categoryId,
        projectId: dto.projectId,
        metadata:
          dto.metadata === undefined
            ? undefined
            : (dto.metadata as Prisma.InputJsonValue),
        version: { increment: 1 },
      },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'RESOURCE', id, 'resource.updated', {
      title: result.title,
    });
    return result;
  }

  async archive(userId: string, id: string): Promise<Resource> {
    const resource = await this.prisma.resource.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!resource) {
      throw new NotFoundException('Ressource introuvable.');
    }
    await this.prisma.resource.update({
      where: { id },
      data: { archivedAt: new Date(), version: { increment: 1 } },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'RESOURCE', id, 'resource.archived', {
      title: result.title,
    });
    return result;
  }

  async restore(userId: string, id: string): Promise<Resource> {
    const resource = await this.prisma.resource.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!resource) {
      throw new NotFoundException('Ressource introuvable.');
    }
    if (!resource.archivedAt) {
      throw new BadRequestException("Cette ressource n'est pas archivée.");
    }
    await this.prisma.resource.update({
      where: { id },
      data: { archivedAt: null, version: { increment: 1 } },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'RESOURCE', id, 'resource.restored', {
      title: result.title,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const resource = await this.prisma.resource.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!resource) {
      throw new NotFoundException('Ressource introuvable.');
    }
    assertVersion(resource.version, expectedVersion);
    await this.prisma.resource.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date(),
        version: { increment: 1 },
      },
    });
    await this.activities?.record(userId, 'RESOURCE', id, 'resource.deleted', {
      title: resource.title,
    });
  }

  private assertUrlRequired(
    type: ResourceType,
    url: string | null | undefined,
  ): void {
    const requiresUrl =
      type === ResourceType.LINK ||
      type === ResourceType.DOCUMENTATION ||
      type === ResourceType.GITHUB_REPOSITORY;
    if (requiresUrl && !url) {
      throw new BadRequestException(
        'Une URL est requise pour ce type de ressource.',
      );
    }
  }
}

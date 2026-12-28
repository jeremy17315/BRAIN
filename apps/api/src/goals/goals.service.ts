import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Goal, Paginated } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import {
  assertCoherentDates,
  toDateUpdate,
} from '../common/validation/dates.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import type {
  CreateGoalDto,
  ListGoalsQueryDto,
  UpdateGoalDto,
} from './dto/goal.dto.js';
import { goalInclude, mapGoal } from './goals.mapper.js';

@Injectable()
export class GoalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly projects: ProjectsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListGoalsQueryDto,
  ): Promise<Paginated<Goal>> {
    const where: Prisma.GoalWhereInput = {
      userId,
      deletedAt: null,
      archivedAt:
        query.archived || query.status === 'ARCHIVED' ? { not: null } : null,
      ...(query.status && query.status !== 'ARCHIVED'
        ? { status: query.status }
        : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q
        ? {
            OR: ['title', 'description'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const orderBy: Prisma.GoalOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { title: 'asc' }
          : query.sort === 'target'
            ? { targetDate: { sort: 'asc', nulls: 'last' } }
            : { createdAt: 'desc' };
    const [goals, total] = await this.prisma.$transaction([
      this.prisma.goal.findMany({
        where,
        include: goalInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.goal.count({ where }),
    ]);
    return {
      items: goals.map(mapGoal),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findOne(userId: string, id: string): Promise<Goal> {
    const goal = await this.prisma.goal.findFirst({
      where: { id, userId, deletedAt: null },
      include: goalInclude,
    });
    if (!goal) {
      throw new NotFoundException('Objectif introuvable.');
    }
    return mapGoal(goal);
  }

  async create(userId: string, dto: CreateGoalDto): Promise<Goal> {
    await this.categories.assertOwned(userId, dto.categoryId);
    await this.projects.assertManyOwned(userId, dto.projectIds ?? []);
    assertCoherentDates(dto.startDate, dto.targetDate);
    const id = await this.prisma.$transaction(async (transaction) => {
      const goal = await transaction.goal.create({
        data: {
          userId,
          title: dto.title.trim(),
          description: dto.description ?? null,
          categoryId: dto.categoryId ?? null,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
          priority: dto.priority ?? 'MEDIUM',
          status: dto.status ?? 'NOT_STARTED',
          progress: dto.progress ?? 0,
        },
      });
      if (dto.projectIds && dto.projectIds.length > 0) {
        await transaction.goalProject.createMany({
          data: Array.from(new Set(dto.projectIds)).map((projectId) => ({
            goalId: goal.id,
            projectId,
          })),
        });
      }
      return goal.id;
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'GOAL', id, 'goal.created', {
      title: result.title,
    });
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateGoalDto,
    expectedVersion?: number,
  ): Promise<Goal> {
    const current = await this.prisma.goal.findFirst({
      where: { id, userId, deletedAt: null },
      include: { projects: { select: { projectId: true } } },
    });
    if (!current) {
      throw new NotFoundException('Objectif introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    if (current.status === 'ARCHIVED' && dto.status) {
      throw new BadRequestException(
        "Restaurez l'objectif avant de modifier son statut.",
      );
    }
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }
    if (dto.projectIds !== undefined) {
      // Un lien inchangé reste accepté même si le projet a été supprimé depuis.
      const linked = new Set(current.projects.map((link) => link.projectId));
      await this.projects.assertManyOwned(
        userId,
        dto.projectIds.filter((projectId) => !linked.has(projectId)),
      );
    }
    assertCoherentDates(
      dto.startDate === undefined ? current.startDate : dto.startDate,
      dto.targetDate === undefined ? current.targetDate : dto.targetDate,
    );
    const { projectIds, ...scalar } = dto;
    if (Object.keys(scalar).length === 0 && projectIds === undefined) {
      throw new BadRequestException('Aucune modification fournie.');
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.goal.update({
        where: { id, ...versionFilter(expectedVersion) },
        data: {
          ...scalar,
          startDate: toDateUpdate(dto.startDate),
          targetDate: toDateUpdate(dto.targetDate),
          version: { increment: 1 },
        },
      });
      if (projectIds !== undefined) {
        await transaction.goalProject.deleteMany({ where: { goalId: id } });
        if (projectIds.length > 0) {
          await transaction.goalProject.createMany({
            data: Array.from(new Set(projectIds)).map((projectId) => ({
              goalId: id,
              projectId,
            })),
          });
        }
      }
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'GOAL', id, 'goal.updated', {
      title: result.title,
    });
    return result;
  }

  async archive(userId: string, id: string): Promise<Goal> {
    const goal = await this.prisma.goal.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!goal) {
      throw new NotFoundException('Objectif introuvable.');
    }
    if (goal.status !== 'ARCHIVED') {
      await this.prisma.goal.update({
        where: { id },
        data: {
          statusBeforeArchive: goal.status,
          status: 'ARCHIVED',
          archivedAt: new Date(),
          version: { increment: 1 },
        },
      });
    }
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'GOAL', id, 'goal.archived', {
      title: result.title,
    });
    return result;
  }

  async restore(userId: string, id: string): Promise<Goal> {
    const goal = await this.prisma.goal.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!goal) {
      throw new NotFoundException('Objectif introuvable.');
    }
    if (goal.status !== 'ARCHIVED') {
      throw new BadRequestException("Cet objectif n'est pas archivé.");
    }
    await this.prisma.goal.update({
      where: { id },
      data: {
        status: goal.statusBeforeArchive ?? 'NOT_STARTED',
        statusBeforeArchive: null,
        archivedAt: null,
        version: { increment: 1 },
      },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'GOAL', id, 'goal.restored', {
      title: result.title,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const goal = await this.prisma.goal.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!goal) {
      throw new NotFoundException('Objectif introuvable.');
    }
    assertVersion(goal.version, expectedVersion);
    await this.prisma.goal.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date(),
        statusBeforeArchive:
          goal.status === 'ARCHIVED' ? goal.statusBeforeArchive : goal.status,
        status: 'ARCHIVED',
        version: { increment: 1 },
      },
    });
    await this.activities?.record(userId, 'GOAL', id, 'goal.deleted', {
      title: goal.title,
    });
  }
}

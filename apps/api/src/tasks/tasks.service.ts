import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Paginated, SubTask, Task } from '@brain/shared';
import { Prisma } from '@prisma/client';
import {
  assertCoherentDates,
  toDateUpdate,
} from '../common/validation/dates.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { TagsService } from '../tags/tags.service.js';
import type {
  CreateSubTaskDto,
  CreateTaskDto,
  ListTasksQueryDto,
  UpdateSubTaskDto,
  UpdateTaskDto,
} from './dto/task.dto.js';
import { mapTask, taskInclude } from './tasks.mapper.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly tags: TagsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListTasksQueryDto,
  ): Promise<Paginated<Task>> {
    const where: Prisma.TaskWhereInput = {
      userId,
      deletedAt: null,
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.tag
        ? { tags: { some: { tag: { name: query.tag.toLowerCase() } } } }
        : {}),
      ...(query.q
        ? {
            OR: ['title', 'description'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const now = new Date();
    if (query.due === 'overdue') {
      where.AND = [
        { dueDate: { lt: now } },
        { status: { notIn: ['DONE', 'CANCELLED'] } },
      ];
    } else if (query.due === 'today') {
      const start = new Date(now);
      start.setUTCHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);
      where.dueDate = { gte: start, lt: end };
    } else if (query.due === 'week') {
      const end = new Date(now);
      end.setUTCDate(end.getUTCDate() + 7);
      where.dueDate = { gte: now, lte: end };
    } else if (query.due === 'none') {
      where.dueDate = null;
    }

    const orderBy: Prisma.TaskOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { title: 'asc' }
          : query.sort === 'due'
            ? { dueDate: { sort: 'asc', nulls: 'last' } }
            : { createdAt: 'desc' };
    const [tasks, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        include: taskInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.task.count({ where }),
    ]);
    return {
      items: tasks.map(mapTask),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findOne(userId: string, id: string): Promise<Task> {
    const task = await this.prisma.task.findFirst({
      where: { id, userId, deletedAt: null },
      include: taskInclude,
    });
    if (!task) {
      throw new NotFoundException('Tâche introuvable.');
    }
    return mapTask(task);
  }

  async create(userId: string, dto: CreateTaskDto): Promise<Task> {
    await this.projects.assertOwned(userId, dto.projectId);
    assertCoherentDates(dto.startDate, dto.dueDate);
    const id = await this.prisma.$transaction(async (transaction) => {
      const tagIds = await this.tags.resolve(userId, dto.tags, transaction);
      const task = await transaction.task.create({
        data: {
          userId,
          projectId: dto.projectId ?? null,
          title: dto.title.trim(),
          description: dto.description ?? null,
          priority: dto.priority ?? 'MEDIUM',
          status: dto.status ?? 'TODO',
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          completedAt: dto.status === 'DONE' ? new Date() : null,
          estimatedMinutes: dto.estimatedMinutes ?? null,
          actualMinutes: dto.actualMinutes ?? null,
          position: dto.position ?? 0,
        },
      });
      if (tagIds.length > 0) {
        await transaction.taskTag.createMany({
          data: tagIds.map((tagId) => ({ taskId: task.id, tagId })),
        });
      }
      return task.id;
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'TASK', id, 'task.created', {
      title: result.title,
    });
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateTaskDto,
    expectedVersion?: number,
  ): Promise<Task> {
    const current = await this.prisma.task.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!current) {
      throw new NotFoundException('Tâche introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    // Un lien inchangé reste accepté même si le projet a été supprimé depuis.
    if (dto.projectId !== undefined && dto.projectId !== current.projectId) {
      await this.projects.assertOwned(userId, dto.projectId);
    }
    assertCoherentDates(
      dto.startDate === undefined ? current.startDate : dto.startDate,
      dto.dueDate === undefined ? current.dueDate : dto.dueDate,
    );
    const { tags: tagNames, ...scalar } = dto;
    if (Object.keys(scalar).length === 0 && tagNames === undefined) {
      throw new BadRequestException('Aucune modification fournie.');
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.task.update({
        where: { id, ...versionFilter(expectedVersion) },
        data: {
          ...scalar,
          startDate: toDateUpdate(dto.startDate),
          dueDate: toDateUpdate(dto.dueDate),
          ...(dto.status === undefined
            ? {}
            : {
                completedAt:
                  dto.status === 'DONE'
                    ? (current.completedAt ?? new Date())
                    : null,
              }),
          version: { increment: 1 },
        },
      });
      if (tagNames !== undefined) {
        const tagIds = await this.tags.resolve(userId, tagNames, transaction);
        await transaction.taskTag.deleteMany({ where: { taskId: id } });
        if (tagIds.length > 0) {
          await transaction.taskTag.createMany({
            data: tagIds.map((tagId) => ({ taskId: id, tagId })),
          });
        }
      }
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'TASK', id, 'task.updated', {
      title: result.title,
      status: result.status,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const task = await this.prisma.task.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!task) {
      throw new NotFoundException('Tâche introuvable.');
    }
    assertVersion(task.version, expectedVersion);
    await this.prisma.task.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    await this.activities?.record(userId, 'TASK', id, 'task.deleted', {
      title: task.title,
    });
  }

  async createSubTask(
    userId: string,
    taskId: string,
    dto: CreateSubTaskDto,
  ): Promise<SubTask> {
    await this.assertTaskOwned(userId, taskId);
    const subTask = await this.prisma.subTask.create({
      data: {
        userId,
        taskId,
        title: dto.title.trim(),
        position: dto.position ?? 0,
      },
    });
    await this.activities?.record(
      userId,
      'SUBTASK',
      subTask.id,
      'subtask.created',
      {
        title: subTask.title,
        taskId,
      },
    );
    return this.mapSubTask(subTask);
  }

  async updateSubTask(
    userId: string,
    taskId: string,
    subTaskId: string,
    dto: UpdateSubTaskDto,
  ): Promise<SubTask> {
    await this.assertTaskOwned(userId, taskId);
    const current = await this.prisma.subTask.findFirst({
      where: { id: subTaskId, taskId, userId },
    });
    if (!current) {
      throw new NotFoundException('Sous-tâche introuvable.');
    }
    const subTask = await this.prisma.subTask.update({
      where: { id: subTaskId },
      data: {
        title: dto.title?.trim(),
        position: dto.position,
        ...(dto.isCompleted === undefined
          ? {}
          : {
              isCompleted: dto.isCompleted,
              completedAt: dto.isCompleted ? new Date() : null,
            }),
        version: { increment: 1 },
      },
    });
    await this.activities?.record(
      userId,
      'SUBTASK',
      subTaskId,
      'subtask.updated',
      {
        title: subTask.title,
        taskId,
        isCompleted: subTask.isCompleted,
      },
    );
    return this.mapSubTask(subTask);
  }

  async removeSubTask(
    userId: string,
    taskId: string,
    subTaskId: string,
  ): Promise<void> {
    await this.assertTaskOwned(userId, taskId);
    const subTask = await this.prisma.subTask.findFirst({
      where: { id: subTaskId, taskId, userId },
    });
    if (!subTask) {
      throw new NotFoundException('Sous-tâche introuvable.');
    }
    await this.prisma.subTask.delete({ where: { id: subTaskId } });
    await this.activities?.record(
      userId,
      'SUBTASK',
      subTaskId,
      'subtask.deleted',
      {
        title: subTask.title,
        taskId,
      },
    );
  }

  private async assertTaskOwned(userId: string, taskId: string): Promise<void> {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!task) {
      throw new NotFoundException('Tâche introuvable.');
    }
  }

  private mapSubTask(subTask: {
    id: string;
    title: string;
    isCompleted: boolean;
    completedAt: Date | null;
    position: number;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }): SubTask {
    return {
      id: subTask.id,
      title: subTask.title,
      isCompleted: subTask.isCompleted,
      completedAt: subTask.completedAt?.toISOString() ?? null,
      position: subTask.position,
      version: subTask.version,
      createdAt: subTask.createdAt.toISOString(),
      updatedAt: subTask.updatedAt.toISOString(),
    };
  }
}

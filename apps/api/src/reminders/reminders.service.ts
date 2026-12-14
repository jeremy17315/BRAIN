import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Paginated, Reminder } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import type {
  CreateReminderDto,
  ListRemindersQueryDto,
  UpdateReminderDto,
} from './dto/reminder.dto.js';
import { mapReminder, reminderInclude } from './reminders.mapper.js';

@Injectable()
export class RemindersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListRemindersQueryDto,
  ): Promise<Paginated<Reminder>> {
    const where: Prisma.ReminderWhereInput = {
      userId,
      ...(query.status
        ? { status: query.status }
        : { status: { not: 'CANCELLED' } }),
      ...(query.from || query.to
        ? {
            remindAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
    const [reminders, total] = await this.prisma.$transaction([
      this.prisma.reminder.findMany({
        where,
        include: reminderInclude,
        orderBy: { remindAt: query.sort ?? 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.reminder.count({ where }),
    ]);
    return {
      items: reminders.map(mapReminder),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async create(userId: string, dto: CreateReminderDto): Promise<Reminder> {
    await this.assertTarget(userId, dto);
    const reminder = await this.prisma.reminder.create({
      data: {
        userId,
        title: dto.title.trim(),
        remindAt: new Date(dto.remindAt),
        channel: dto.channel ?? 'IN_APP',
        taskId: dto.taskId ?? null,
        projectId: dto.projectId ?? null,
        calendarEventId: dto.calendarEventId ?? null,
      },
      include: reminderInclude,
    });
    await this.activities?.record(
      userId,
      'REMINDER',
      reminder.id,
      'reminder.created',
      {
        title: reminder.title,
      },
    );
    return mapReminder(reminder);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateReminderDto,
  ): Promise<Reminder> {
    const current = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!current) {
      throw new NotFoundException('Rappel introuvable.');
    }
    const target = {
      taskId: dto.taskId === undefined ? current.taskId : dto.taskId,
      projectId:
        dto.projectId === undefined ? current.projectId : dto.projectId,
      calendarEventId:
        dto.calendarEventId === undefined
          ? current.calendarEventId
          : dto.calendarEventId,
    };
    await this.assertTarget(userId, target);
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Aucune modification fournie.');
    }
    const reminder = await this.prisma.reminder.update({
      where: { id },
      data: {
        title: dto.title?.trim(),
        remindAt: dto.remindAt ? new Date(dto.remindAt) : undefined,
        channel: dto.channel,
        status: dto.status,
        sentAt:
          dto.status === undefined
            ? undefined
            : dto.status === 'SENT'
              ? new Date()
              : null,
        ...target,
      },
      include: reminderInclude,
    });
    await this.activities?.record(userId, 'REMINDER', id, 'reminder.updated', {
      title: reminder.title,
      status: reminder.status,
    });
    return mapReminder(reminder);
  }

  async remove(userId: string, id: string): Promise<void> {
    const reminder = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!reminder) {
      throw new NotFoundException('Rappel introuvable.');
    }
    await this.prisma.reminder.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
    await this.activities?.record(
      userId,
      'REMINDER',
      id,
      'reminder.cancelled',
      {
        title: reminder.title,
      },
    );
  }

  private async assertTarget(
    userId: string,
    target: {
      taskId?: string | null;
      projectId?: string | null;
      calendarEventId?: string | null;
    },
  ): Promise<void> {
    const ids = [
      target.taskId,
      target.projectId,
      target.calendarEventId,
    ].filter(Boolean);
    if (ids.length !== 1) {
      throw new BadRequestException(
        'Un rappel doit cibler exactement une tâche, un projet ou un événement.',
      );
    }
    if (target.taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: target.taskId, userId, deletedAt: null },
      });
      if (!task) {
        throw new BadRequestException('Tâche cible invalide.');
      }
    } else if (target.projectId) {
      const project = await this.prisma.project.findFirst({
        where: { id: target.projectId, userId, deletedAt: null },
      });
      if (!project) {
        throw new BadRequestException('Projet cible invalide.');
      }
    } else if (target.calendarEventId) {
      const event = await this.prisma.calendarEvent.findFirst({
        where: { id: target.calendarEventId, userId, deletedAt: null },
      });
      if (!event) {
        throw new BadRequestException('Événement cible invalide.');
      }
    }
  }
}

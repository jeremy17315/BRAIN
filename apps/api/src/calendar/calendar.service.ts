import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { CalendarEvent, CalendarItem } from '@brain/shared';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { assertCoherentDates } from '../common/validation/dates.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import type {
  CalendarQueryDto,
  CreateCalendarEventDto,
  UpdateCalendarEventDto,
} from './dto/calendar.dto.js';
import { calendarEventInclude, mapCalendarEvent } from './calendar.mapper.js';

@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly projects: ProjectsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async getCalendar(
    userId: string,
    query: CalendarQueryDto,
  ): Promise<CalendarItem[]> {
    const from = new Date(query.from);
    const to = new Date(query.to);
    if (from > to) {
      throw new BadRequestException(
        'La date de début doit précéder la date de fin.',
      );
    }
    if (to.getTime() - from.getTime() > 400 * 86_400_000) {
      throw new BadRequestException(
        'La plage calendrier est limitée à 400 jours.',
      );
    }

    const [tasks, projects, reminders, events] = await this.prisma.$transaction(
      [
        this.prisma.task.findMany({
          where: {
            userId,
            deletedAt: null,
            dueDate: { gte: from, lte: to },
            ...(query.projectId ? { projectId: query.projectId } : {}),
            ...(query.categoryId
              ? { project: { categoryId: query.categoryId } }
              : {}),
          },
          include: { project: { select: { id: true, categoryId: true } } },
        }),
        this.prisma.project.findMany({
          where: {
            userId,
            deletedAt: null,
            status: { not: 'ARCHIVED' },
            OR: [
              { startDate: { gte: from, lte: to } },
              { deadline: { gte: from, lte: to } },
            ],
            ...(query.projectId ? { id: query.projectId } : {}),
            ...(query.categoryId ? { categoryId: query.categoryId } : {}),
          },
        }),
        this.prisma.reminder.findMany({
          where: {
            userId,
            remindAt: { gte: from, lte: to },
            status: { not: 'CANCELLED' },
            ...(query.projectId
              ? {
                  OR: [
                    { projectId: query.projectId },
                    { task: { projectId: query.projectId } },
                    { calendarEvent: { projectId: query.projectId } },
                  ],
                }
              : {}),
            ...(query.categoryId
              ? {
                  OR: [
                    { project: { categoryId: query.categoryId } },
                    { task: { project: { categoryId: query.categoryId } } },
                    { calendarEvent: { categoryId: query.categoryId } },
                  ],
                }
              : {}),
          },
          include: {
            task: {
              select: {
                id: true,
                projectId: true,
                project: { select: { categoryId: true } },
              },
            },
            project: { select: { id: true, categoryId: true } },
            calendarEvent: {
              select: { id: true, projectId: true, categoryId: true },
            },
          },
        }),
        this.prisma.calendarEvent.findMany({
          where: {
            userId,
            deletedAt: null,
            startAt: { gte: from, lte: to },
            ...(query.projectId ? { projectId: query.projectId } : {}),
            ...(query.categoryId ? { categoryId: query.categoryId } : {}),
          },
        }),
      ],
    );

    const items: CalendarItem[] = [];
    for (const task of tasks) {
      items.push({
        id: `task-due:${task.id}`,
        type: 'TASK_DUE',
        title: task.title,
        date: task.dueDate?.toISOString() as string,
        endDate: null,
        status: task.status,
        resourceType: 'task',
        resourceId: task.id,
        projectId: task.projectId,
        categoryId: task.project?.categoryId ?? null,
      });
    }
    for (const project of projects) {
      if (
        project.startDate &&
        project.startDate >= from &&
        project.startDate <= to
      ) {
        items.push({
          id: `project-start:${project.id}`,
          type: 'PROJECT_START',
          title: `Début · ${project.name}`,
          date: project.startDate.toISOString(),
          endDate: null,
          status: project.status,
          resourceType: 'project',
          resourceId: project.id,
          projectId: project.id,
          categoryId: project.categoryId,
        });
      }
      if (
        project.deadline &&
        project.deadline >= from &&
        project.deadline <= to
      ) {
        items.push({
          id: `project-deadline:${project.id}`,
          type: 'PROJECT_DEADLINE',
          title: `Échéance · ${project.name}`,
          date: project.deadline.toISOString(),
          endDate: null,
          status: project.status,
          resourceType: 'project',
          resourceId: project.id,
          projectId: project.id,
          categoryId: project.categoryId,
        });
      }
    }
    for (const reminder of reminders) {
      items.push({
        id: `reminder:${reminder.id}`,
        type: 'REMINDER',
        title: reminder.title,
        date: reminder.remindAt.toISOString(),
        endDate: null,
        status: reminder.status,
        resourceType: 'reminder',
        resourceId: reminder.id,
        projectId:
          reminder.projectId ??
          reminder.task?.projectId ??
          reminder.calendarEvent?.projectId ??
          null,
        categoryId:
          reminder.project?.categoryId ??
          reminder.task?.project?.categoryId ??
          reminder.calendarEvent?.categoryId ??
          null,
      });
    }
    for (const event of events) {
      items.push({
        id: `event:${event.id}`,
        type: 'EVENT',
        title: event.title,
        date: event.startAt.toISOString(),
        endDate: event.endAt?.toISOString() ?? null,
        status: null,
        resourceType: 'event',
        resourceId: event.id,
        projectId: event.projectId,
        categoryId: event.categoryId,
      });
    }
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }

  async findEvents(
    userId: string,
    query: CalendarQueryDto,
  ): Promise<CalendarEvent[]> {
    const events = await this.prisma.calendarEvent.findMany({
      where: {
        userId,
        deletedAt: null,
        startAt: { gte: new Date(query.from), lte: new Date(query.to) },
        ...(query.projectId ? { projectId: query.projectId } : {}),
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      },
      include: calendarEventInclude,
      orderBy: { startAt: 'asc' },
    });
    return events.map(mapCalendarEvent);
  }

  async findEvent(userId: string, id: string): Promise<CalendarEvent> {
    const event = await this.prisma.calendarEvent.findFirst({
      where: { id, userId, deletedAt: null },
      include: calendarEventInclude,
    });
    if (!event) {
      throw new NotFoundException('Événement introuvable.');
    }
    return mapCalendarEvent(event);
  }

  async createEvent(
    userId: string,
    dto: CreateCalendarEventDto,
  ): Promise<CalendarEvent> {
    await this.categories.assertOwned(userId, dto.categoryId);
    await this.projects.assertOwned(userId, dto.projectId);
    assertCoherentDates(dto.startAt, dto.endAt);
    const event = await this.prisma.calendarEvent.create({
      data: {
        userId,
        title: dto.title.trim(),
        description: dto.description ?? null,
        location: dto.location ?? null,
        projectId: dto.projectId ?? null,
        categoryId: dto.categoryId ?? null,
        startAt: new Date(dto.startAt),
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        allDay: dto.allDay ?? false,
      },
    });
    const result = await this.findEvent(userId, event.id);
    await this.activities?.record(
      userId,
      'CALENDAR_EVENT',
      event.id,
      'calendar_event.created',
      {
        title: result.title,
      },
    );
    return result;
  }

  async updateEvent(
    userId: string,
    id: string,
    dto: UpdateCalendarEventDto,
    expectedVersion?: number,
  ): Promise<CalendarEvent> {
    const current = await this.prisma.calendarEvent.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!current) {
      throw new NotFoundException('Événement introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }
    // Un lien inchangé reste accepté même si le projet a été supprimé depuis.
    if (dto.projectId !== undefined && dto.projectId !== current.projectId) {
      await this.projects.assertOwned(userId, dto.projectId);
    }
    assertCoherentDates(
      dto.startAt === undefined ? current.startAt : dto.startAt,
      dto.endAt === undefined ? current.endAt : dto.endAt,
    );
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Aucune modification fournie.');
    }
    await this.prisma.calendarEvent.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        title: dto.title?.trim(),
        description: dto.description,
        location: dto.location,
        projectId: dto.projectId,
        categoryId: dto.categoryId,
        startAt: dto.startAt ? new Date(dto.startAt) : undefined,
        endAt:
          dto.endAt === undefined
            ? undefined
            : dto.endAt
              ? new Date(dto.endAt)
              : null,
        allDay: dto.allDay,
        version: { increment: 1 },
      },
    });
    const result = await this.findEvent(userId, id);
    await this.activities?.record(
      userId,
      'CALENDAR_EVENT',
      id,
      'calendar_event.updated',
      {
        title: result.title,
      },
    );
    return result;
  }

  async removeEvent(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const event = await this.prisma.calendarEvent.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!event) {
      throw new NotFoundException('Événement introuvable.');
    }
    assertVersion(event.version, expectedVersion);
    await this.prisma.calendarEvent.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    await this.activities?.record(
      userId,
      'CALENDAR_EVENT',
      id,
      'calendar_event.deleted',
      {
        title: event.title,
      },
    );
  }
}

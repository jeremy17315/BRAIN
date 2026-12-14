import type { CalendarEvent } from '@brain/shared';
import type { Prisma } from '@prisma/client';
import { mapCategory } from '../common/mappers.js';

export const calendarEventInclude = {
  project: { select: { id: true, name: true } },
  category: true,
} satisfies Prisma.CalendarEventInclude;

export type CalendarEventWithRelations = Prisma.CalendarEventGetPayload<{
  include: typeof calendarEventInclude;
}>;

export function mapCalendarEvent(
  event: CalendarEventWithRelations,
): CalendarEvent {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    project: event.project,
    category: mapCategory(event.category),
    startAt: event.startAt.toISOString(),
    endAt: event.endAt?.toISOString() ?? null,
    allDay: event.allDay,
    version: event.version,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

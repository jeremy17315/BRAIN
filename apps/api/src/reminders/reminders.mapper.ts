import type { Reminder } from '@brain/shared';
import type { Prisma } from '@prisma/client';

export const reminderInclude = {
  task: { select: { id: true, title: true } },
  project: { select: { id: true, name: true } },
  calendarEvent: { select: { id: true, title: true } },
} satisfies Prisma.ReminderInclude;

export type ReminderWithRelations = Prisma.ReminderGetPayload<{
  include: typeof reminderInclude;
}>;

export function mapReminder(reminder: ReminderWithRelations): Reminder {
  return {
    id: reminder.id,
    title: reminder.title,
    remindAt: reminder.remindAt.toISOString(),
    channel: reminder.channel,
    status: reminder.status,
    task: reminder.task,
    project: reminder.project,
    calendarEvent: reminder.calendarEvent,
    sentAt: reminder.sentAt?.toISOString() ?? null,
    createdAt: reminder.createdAt.toISOString(),
    updatedAt: reminder.updatedAt.toISOString(),
  };
}

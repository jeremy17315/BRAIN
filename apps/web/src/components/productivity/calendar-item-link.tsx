import Link from 'next/link';
import type { CalendarItem } from '@brain/shared';
import { formatTime } from '@/lib/calendar';

const labels = {
  TASK_DUE: 'Tâche',
  PROJECT_START: 'Début projet',
  PROJECT_DEADLINE: 'Échéance projet',
  REMINDER: 'Rappel',
  EVENT: 'Événement',
};
const colors = {
  TASK_DUE: 'bg-orange-100 text-orange-800',
  PROJECT_START: 'bg-blue-100 text-blue-800',
  PROJECT_DEADLINE: 'bg-red-100 text-red-800',
  REMINDER: 'bg-violet-100 text-violet-800',
  EVENT: 'bg-emerald-100 text-emerald-800',
};

export function CalendarItemLink({
  item,
  compact = false,
}: {
  item: CalendarItem;
  compact?: boolean;
}) {
  const href =
    item.resourceType === 'task'
      ? `/tasks/${item.resourceId}`
      : item.resourceType === 'project'
        ? `/projects/${item.resourceId}`
        : item.resourceType === 'event'
          ? `/calendar/events/${item.resourceId}`
          : '/reminders';
  return (
    <Link
      href={href}
      className={`block rounded-md px-2 py-1 text-xs ${colors[item.type]} hover:opacity-80`}
      title={`${labels[item.type]} · ${item.title}`}
    >
      <span className="mr-1 text-[10px] font-medium">{formatTime(item.date)}</span>
      <span className={compact ? 'line-clamp-1' : ''}>{item.title}</span>
    </Link>
  );
}

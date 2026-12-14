import type { CalendarView } from '@brain/shared';

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseDate(value?: string): Date {
  const parsed =
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : new Date();
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function startOfWeek(date: Date): Date {
  const day = date.getUTCDay();
  return addDays(date, day === 0 ? -6 : 1 - day);
}

export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function calendarRange(view: CalendarView, value?: string) {
  const date = parseDate(value);
  if (view === 'day') {
    return { date, start: date, end: addDays(date, 1), days: [date] };
  }
  if (view === 'week') {
    const start = startOfWeek(date);
    return {
      date,
      start,
      end: addDays(start, 7),
      days: Array.from({ length: 7 }, (_, index) => addDays(start, index)),
    };
  }
  const month = startOfMonth(date);
  const start = startOfWeek(month);
  return {
    date,
    start,
    end: addDays(start, 42),
    days: Array.from({ length: 42 }, (_, index) => addDays(start, index)),
  };
}

export function shiftDate(date: Date, view: CalendarView, delta: number): string {
  if (view === 'day') return dateKey(addDays(date, delta));
  if (view === 'week') return dateKey(addDays(date, delta * 7));
  return dateKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1)));
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(value));
}

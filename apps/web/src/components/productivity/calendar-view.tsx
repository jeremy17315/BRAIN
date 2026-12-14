import type { CalendarItem, CalendarView } from '@brain/shared';
import { CalendarItemLink } from '@/components/productivity/calendar-item-link';
import { calendarRange, dateKey } from '@/lib/calendar';

export function CalendarViewGrid({
  items,
  view,
  date,
}: {
  items: CalendarItem[];
  view: CalendarView;
  date?: string;
}) {
  const { days } = calendarRange(view, date);
  if (view === 'day') {
    return (
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        {items.length > 0 ? (
          items.map((item) => <CalendarItemLink key={item.id} item={item} />)
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">Aucun élément ce jour.</p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`grid gap-2 ${view === 'week' ? 'grid-cols-1 md:grid-cols-7' : 'grid-cols-1 sm:grid-cols-7'}`}
    >
      {days.map((day) => {
        const key = dateKey(day);
        const dayItems = items.filter((item) => dateKey(new Date(item.date)) === key);
        return (
          <section
            key={key}
            className="min-h-28 rounded-lg border border-slate-200 bg-white p-2 sm:min-h-36"
          >
            <header className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-medium text-slate-600">
                {new Intl.DateTimeFormat('fr-FR', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  timeZone: 'UTC',
                }).format(day)}
              </span>
              {dayItems.length > 0 ? (
                <span className="text-[10px] text-slate-400">{dayItems.length}</span>
              ) : null}
            </header>
            <div className="space-y-1">
              {dayItems.slice(0, view === 'month' ? 4 : dayItems.length).map((item) => (
                <CalendarItemLink key={item.id} item={item} compact={view === 'month'} />
              ))}
              {view === 'month' && dayItems.length > 4 ? (
                <p className="px-1 text-[10px] text-slate-400">+{dayItems.length - 4} autre(s)</p>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

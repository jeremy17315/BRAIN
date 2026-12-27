import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { CalendarView } from '@brain/shared';
import { CalendarViewGrid } from '@/components/productivity/calendar-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { calendarRange, dateKey, shiftDate } from '@/lib/calendar';
import { getCalendar, getCategories, getProjects } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export default async function CalendarPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const view: CalendarView =
    values.view === 'day' || values.view === 'week' ? values.view : 'month';
  const range = calendarRange(view, values.date);
  const [items, projects, categories] = await Promise.all([
    getCalendar({
      from: range.start.toISOString(),
      to: new Date(range.end.getTime() - 1).toISOString(),
      projectId: values.projectId,
      categoryId: values.categoryId,
    }),
    getProjects({ page: 1, pageSize: 100 }),
    getCategories(),
  ]);
  const currentDate = dateKey(range.date);
  const href = (target: string) => `/calendar?view=${target}&date=${currentDate}`;
  const navigate = (delta: number) =>
    `/calendar?view=${view}&date=${shiftDate(range.date, view, delta)}`;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Calendrier</h1>
          <p className="mt-2 text-slate-600">
            Échéances, projets, rappels et événements personnels. Heures affichées en UTC.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/calendar/events/new" />}
        >
          <Plus /> Nouvel événement
        </Button>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            variant={view === 'day' ? 'default' : 'outline'}
            size="sm"
            render={<Link href={href('day')} />}
          >
            Jour
          </Button>
          <Button
            variant={view === 'week' ? 'default' : 'outline'}
            size="sm"
            render={<Link href={href('week')} />}
          >
            Semaine
          </Button>
          <Button
            variant={view === 'month' ? 'default' : 'outline'}
            size="sm"
            render={<Link href={href('month')} />}
          >
            Mois
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            render={<Link href={navigate(-1)} aria-label="Période précédente" />}
          >
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" render={<Link href={`/calendar?view=${view}`} />}>
            Aujourd’hui
          </Button>
          <Button
            variant="outline"
            size="icon"
            render={<Link href={navigate(1)} aria-label="Période suivante" />}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <form
        method="get"
        action="/calendar"
        className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5"
      >
        <input type="hidden" name="view" value={view} />
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" name="date" type="date" defaultValue={currentDate} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={values.projectId ?? ''}
            className={selectClass}
          >
            <option value="">Tous</option>
            {projects.items.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={values.categoryId ?? ''}
            className={selectClass}
          >
            <option value="">Toutes</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Filtrer</Button>
        <Button type="button" variant="outline" render={<Link href={`/calendar?view=${view}`} />}>
          Réinitialiser
        </Button>
      </form>
      {items.length > 0 || view !== 'day' ? (
        <CalendarViewGrid items={items} view={view} date={currentDate} />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <CalendarDays className="mx-auto mb-3 size-7 text-violet-500" />
          <p className="text-slate-500">Aucun élément ce jour.</p>
        </div>
      )}
    </div>
  );
}

import { notFound } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { deleteCalendarEventAction } from '@/app/(protected)/calendar-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { CalendarEventForm } from '@/components/productivity/calendar-event-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCalendarEvent, getCategories, getProjects } from '@/lib/content-api';

export default async function CalendarEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [event, categories, projects] = await Promise.all([
    getCalendarEvent(id),
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  if (!event) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{event.title}</h1>
          <p className="mt-2 text-sm text-slate-500">
            Début : {formatDate(event.startAt)}
            {event.location ? ` · ${event.location}` : ''}
          </p>
        </div>
        <ConfirmAction
          action={deleteCalendarEventAction.bind(null, event.id)}
          operation={lifecycleOperation('calendarEvent', event.id, 'delete', event.title)}
          version={event.version}
          variant="destructive"
          confirmation="Supprimer cet événement ?"
        >
          <Trash2 /> Supprimer
        </ConfirmAction>
      </section>
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Modifier l’événement</CardTitle>
          <CardDescription>Les rappels associés conservent leur relation.</CardDescription>
        </CardHeader>
        <CardContent>
          <CalendarEventForm event={event} categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}

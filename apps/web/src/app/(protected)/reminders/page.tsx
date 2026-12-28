import Link from 'next/link';
import { connection } from 'next/server';
import { Bell, Trash2 } from 'lucide-react';
import { deleteReminderAction } from '@/app/(protected)/calendar-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { ReminderForm } from '@/components/productivity/reminder-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCalendarEvents, getProjects, getReminders, getTasks } from '@/lib/content-api';

export default async function RemindersPage() {
  await connection();
  const now = new Date();
  const from = new Date(now);
  from.setUTCFullYear(from.getUTCFullYear() - 1);
  const to = new Date(now);
  to.setUTCFullYear(to.getUTCFullYear() + 1);
  const [reminders, tasks, projects, events] = await Promise.all([
    getReminders({ page: 1, pageSize: 100, sort: 'asc' }),
    getTasks({ page: 1, pageSize: 100 }),
    getProjects({ page: 1, pageSize: 100 }),
    getCalendarEvents({ from: from.toISOString(), to: to.toISOString() }),
  ]);

  return (
    <div className="space-y-7">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Rappels</h1>
        <p className="mt-2 text-slate-600">
          Programmez des rappels sur une tâche, un projet ou un événement.
        </p>
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Nouveau rappel</CardTitle>
            <CardDescription>Une seule cible est autorisée par rappel.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReminderForm tasks={tasks.items} projects={projects.items} events={events} />
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Rappels programmés ({reminders.total})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {reminders.items.map((reminder) => {
              const target = reminder.task ?? reminder.project ?? reminder.calendarEvent;
              const href = reminder.task
                ? `/tasks/${reminder.task.id}`
                : reminder.project
                  ? `/projects/${reminder.project.id}`
                  : reminder.calendarEvent
                    ? `/calendar/events/${reminder.calendarEvent.id}`
                    : '/calendar';
              return (
                <div
                  key={reminder.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <Bell className="size-4 text-violet-600" />
                  <div className="min-w-0 flex-1">
                    <Link href={href} className="font-medium text-[#111c3d] hover:underline">
                      {reminder.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {target ? `${'title' in target ? target.title : target.name} · ` : ''}
                      {formatDate(reminder.remindAt)}
                    </p>
                  </div>
                  <Badge variant="outline">{reminder.status}</Badge>
                  <ConfirmAction
                    action={deleteReminderAction.bind(null, reminder.id)}
                    operation={lifecycleOperation(
                      'reminder',
                      reminder.id,
                      'delete',
                      reminder.title,
                    )}
                    variant="ghost"
                    size="xs"
                    confirmation="Annuler ce rappel ?"
                  >
                    <Trash2 /> Annuler
                  </ConfirmAction>
                </div>
              );
            })}
            {reminders.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                Aucun rappel programmé.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

'use client';

import type { CalendarEvent, Category, Project } from '@brain/shared';
import { saveCalendarEventAction } from '@/app/(protected)/calendar-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toDateTimeLocal, withLinkedProjects } from '@/lib/content';
import { calendarEventFields, saveCalendarEventOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function CalendarEventForm({
  event,
  categories,
  projects,
}: {
  event?: CalendarEvent;
  categories: Category[];
  projects: Project[];
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveCalendarEventAction,
    operation: saveCalendarEventOperation,
    fields: event ? calendarEventFields(event) : undefined,
    version: event?.version,
  });
  return (
    <form {...formProps} className="space-y-5">
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={event?.title} required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={event?.description ?? ''}
          rows={4}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location">Lieu</Label>
        <Input id="location" name="location" defaultValue={event?.location ?? ''} maxLength={255} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startAt">Début</Label>
          <Input
            id="startAt"
            name="startAt"
            type="datetime-local"
            defaultValue={toDateTimeLocal(event?.startAt ?? null)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endAt">Fin</Label>
          <Input
            id="endAt"
            name="endAt"
            type="datetime-local"
            defaultValue={toDateTimeLocal(event?.endAt ?? null)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={event?.project?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucun</option>
            {withLinkedProjects(projects, event?.project).map((project) => (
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
            defaultValue={event?.category?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucune</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="allDay"
          defaultChecked={event?.allDay ?? false}
          className="size-4"
        />{' '}
        Journée entière
      </label>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : event ? 'Enregistrer' : 'Créer l’événement'}
      </Button>
    </form>
  );
}

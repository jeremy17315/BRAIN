'use client';

import { useState } from 'react';
import type { CalendarEvent, Project, Task } from '@brain/shared';
import { saveReminderAction } from '@/app/(protected)/calendar-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createReminderOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function ReminderForm({
  tasks,
  projects,
  events,
}: {
  tasks: Task[];
  projects: Project[];
  events: CalendarEvent[];
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveReminderAction,
    operation: createReminderOperation,
  });
  const [targetType, setTargetType] = useState('taskId');
  const targets = targetType === 'taskId' ? tasks : targetType === 'projectId' ? projects : events;

  return (
    <form {...formProps} className="space-y-5">
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="title">Titre du rappel</Label>
        <Input id="title" name="title" required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="remindAt">Date et heure</Label>
        <Input id="remindAt" name="remindAt" type="datetime-local" required />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="targetType">Type de cible</Label>
          <select
            id="targetType"
            name="targetType"
            value={targetType}
            onChange={(event) => setTargetType(event.target.value)}
            className={selectClass}
          >
            <option value="taskId">Tâche</option>
            <option value="projectId">Projet</option>
            <option value="calendarEventId">Événement</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="targetId">Cible</Label>
          <select id="targetId" name="targetId" required className={selectClass}>
            <option value="">Sélectionner…</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>
                {'title' in target ? target.title : target.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="channel">Canal</Label>
        <select id="channel" name="channel" defaultValue="IN_APP" className={selectClass}>
          <option value="IN_APP">Dans BRAIN</option>
          <option value="LOCAL_NOTIFICATION">Notification locale (mobile)</option>
        </select>
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Création…' : 'Créer le rappel'}
      </Button>
    </form>
  );
}

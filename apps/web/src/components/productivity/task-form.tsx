'use client';

import type { Project, Task } from '@brain/shared';
import { saveTaskAction } from '@/app/(protected)/task-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { priorityLabels, toDateTimeLocal, withLinkedProjects } from '@/lib/content';
import { taskFields, saveTaskOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function TaskForm({
  task,
  projects,
  defaultProjectId,
}: {
  task?: Task;
  projects: Project[];
  defaultProjectId?: string;
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveTaskAction,
    operation: saveTaskOperation,
    fields: task ? taskFields(task) : undefined,
    version: task?.version,
  });
  return (
    <form {...formProps} className="space-y-5">
      {task ? <input type="hidden" name="id" value={task.id} /> : null}
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={task?.title} required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={task?.description ?? ''}
          rows={4}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={task?.project?.id ?? defaultProjectId ?? ''}
            className={selectClass}
          >
            <option value="">Tâche indépendante</option>
            {withLinkedProjects(projects, task?.project).map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priorité</Label>
          <select
            id="priority"
            name="priority"
            defaultValue={task?.priority ?? 'MEDIUM'}
            className={selectClass}
          >
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Statut</Label>
          <select
            id="status"
            name="status"
            defaultValue={task?.status ?? 'TODO'}
            className={selectClass}
          >
            <option value="TODO">À faire</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="WAITING">En attente</option>
            <option value="DONE">Terminé</option>
            <option value="CANCELLED">Annulé</option>
          </select>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startDate">Début</Label>
          <Input
            id="startDate"
            name="startDate"
            type="datetime-local"
            defaultValue={toDateTimeLocal(task?.startDate ?? null)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Échéance</Label>
          <Input
            id="dueDate"
            name="dueDate"
            type="datetime-local"
            defaultValue={toDateTimeLocal(task?.dueDate ?? null)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="estimatedMinutes">Temps estimé (minutes)</Label>
          <Input
            id="estimatedMinutes"
            name="estimatedMinutes"
            type="number"
            min="0"
            defaultValue={task?.estimatedMinutes ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="actualMinutes">Temps passé (minutes)</Label>
          <Input
            id="actualMinutes"
            name="actualMinutes"
            type="number"
            min="0"
            defaultValue={task?.actualMinutes ?? ''}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          name="tags"
          defaultValue={task?.tags.map((tag) => tag.name).join(', ') ?? ''}
          placeholder="urgent, backend"
        />
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : task ? 'Enregistrer' : 'Créer la tâche'}
      </Button>
    </form>
  );
}

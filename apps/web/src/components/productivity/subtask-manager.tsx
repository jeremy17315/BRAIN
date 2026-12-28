'use client';

import type { SubTask, Task } from '@brain/shared';
import {
  createSubTaskAction,
  deleteSubTaskAction,
  toggleSubTaskAction,
} from '@/app/(protected)/task-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSync } from '@/components/sync/sync-provider';
import { useSyncedAction } from '@/components/sync/use-synced-action';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  createSubTaskOperation,
  deleteSubTaskOperation,
  toggleSubTaskOperation,
} from '@/lib/operations';

function SubTaskToggle({ taskId, subTask }: { taskId: string; subTask: SubTask }) {
  const { entries } = useSync();
  // Une bascule en attente compte déjà : la case doit la refléter.
  const { endpoint } = toggleSubTaskOperation(taskId, subTask.id, true);
  const queued = entries.findLast(
    (entry) =>
      entry.endpoint === endpoint && entry.method === 'PATCH' && entry.status === 'pending',
  );
  const isCompleted = queued ? queued.body?.isCompleted === true : subTask.isCompleted;
  const { submit, error } = useSyncedAction({
    action: toggleSubTaskAction.bind(null, taskId, subTask.id, !isCompleted),
    operation: toggleSubTaskOperation(taskId, subTask.id, !isCompleted, subTask.title),
  });

  return (
    <form action={submit}>
      <input
        type="checkbox"
        checked={isCompleted}
        readOnly
        onClick={(event) => event.currentTarget.form?.requestSubmit()}
        className="size-4 cursor-pointer"
        aria-label={`Basculer ${subTask.title}`}
      />
      {error ? (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      ) : null}
    </form>
  );
}

export function SubTaskManager({ task }: { task: Task }) {
  const { state, pending, formProps } = useSyncedForm({
    action: createSubTaskAction,
    operation: createSubTaskOperation,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-medium text-[#111c3d]">Sous-tâches ({task.subTasks.length})</h2>
        <span className="text-sm text-slate-500">{task.progress}%</span>
      </div>
      <div className="space-y-2">
        {task.subTasks.map((subTask) => (
          <div
            key={subTask.id}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3"
          >
            <SubTaskToggle taskId={task.id} subTask={subTask} />
            <span
              className={`flex-1 text-sm ${subTask.isCompleted ? 'text-slate-400 line-through' : ''}`}
            >
              {subTask.title}
            </span>
            <ConfirmAction
              action={deleteSubTaskAction.bind(null, task.id, subTask.id)}
              operation={deleteSubTaskOperation(task.id, subTask.id, subTask.title)}
              variant="ghost"
              size="xs"
              confirmation="Supprimer cette sous-tâche ?"
            >
              Supprimer
            </ConfirmAction>
          </div>
        ))}
        {task.subTasks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            Aucune sous-tâche. Ajoutez des étapes pour calculer une progression détaillée.
          </p>
        ) : null}
      </div>
      <form {...formProps} className="space-y-3">
        <input type="hidden" name="taskId" value={task.id} />
        <div className="flex gap-2">
          <Input name="title" placeholder="Nouvelle sous-tâche…" required maxLength={200} />
          <Button type="submit" disabled={pending} variant="outline">
            {pending ? 'Ajout…' : 'Ajouter'}
          </Button>
        </div>
        <ActionFeedback state={state} />
      </form>
    </div>
  );
}

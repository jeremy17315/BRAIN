'use client';

import { useActionState, useEffect, useRef } from 'react';
import type { Task } from '@brain/shared';
import {
  createSubTaskAction,
  deleteSubTaskAction,
  toggleSubTaskAction,
} from '@/app/(protected)/task-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { initialActionState } from '@/lib/form-state';

export function SubTaskManager({ task }: { task: Task }) {
  const [state, formAction, pending] = useActionState(createSubTaskAction, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') formRef.current?.reset();
  }, [state]);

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
            <form
              action={toggleSubTaskAction.bind(null, task.id, subTask.id, !subTask.isCompleted)}
            >
              <input
                type="checkbox"
                checked={subTask.isCompleted}
                readOnly
                onClick={(event) => event.currentTarget.form?.requestSubmit()}
                className="size-4 cursor-pointer"
                aria-label={`Basculer ${subTask.title}`}
              />
            </form>
            <span
              className={`flex-1 text-sm ${subTask.isCompleted ? 'text-slate-400 line-through' : ''}`}
            >
              {subTask.title}
            </span>
            <ConfirmAction
              action={deleteSubTaskAction.bind(null, task.id, subTask.id)}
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
      <form ref={formRef} action={formAction} className="space-y-3">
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

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { SyncRequest, Task } from '@brain/shared';
import type { ActionState } from '@/lib/form-state';
import {
  createSubTaskOperation,
  deleteSubTaskOperation,
  lifecycleOperation,
  saveTaskOperation,
  statusOperation,
  toggleSubTaskOperation,
} from '@/lib/operations';
import { sendOperation } from '@/lib/send-operation';

export async function saveTaskAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = saveTaskOperation(formData);
  const result = await sendOperation<Task>(
    request,
    formData,
    "La tâche n'a pas pu être enregistrée.",
  );
  if (!result.ok) return result.state;
  const task = result.data;
  revalidatePath('/tasks');
  revalidatePath(`/tasks/${task.id}`);
  if (task.project) revalidatePath(`/projects/${task.project.id}`);
  if (request.operation === 'create') redirect(`/tasks/${task.id}`);
  return { status: 'success', message: 'Tâche mise à jour.' };
}

export async function taskStatusAction(id: string, formData: FormData): Promise<ActionState> {
  const result = await sendOperation<Task>(
    statusOperation('task', id, formData),
    formData,
    'Le statut n’a pas pu être modifié.',
  );
  if (!result.ok) return result.state;
  revalidatePath('/tasks');
  revalidatePath(`/tasks/${id}`);
  if (result.data.project) revalidatePath(`/projects/${result.data.project.id}`);
  return { status: 'success' };
}

export async function deleteTaskAction(id: string, formData?: FormData): Promise<ActionState> {
  const result = await sendOperation(
    lifecycleOperation('task', id, 'delete'),
    formData,
    'La tâche n’a pas pu être supprimée.',
  );
  if (!result.ok) return result.state;
  revalidatePath('/tasks');
  redirect('/tasks');
}

async function sendSubTask(
  request: SyncRequest,
  formData: FormData | undefined,
  fallback: string,
  message?: string,
): Promise<ActionState> {
  const result = await sendOperation(request, formData, fallback);
  if (!result.ok) return result.state;
  revalidatePath(`/tasks/${request.resourceId}`);
  revalidatePath('/tasks');
  return { status: 'success', message };
}

export async function createSubTaskAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return sendSubTask(
    createSubTaskOperation(formData),
    formData,
    "La sous-tâche n'a pas pu être créée.",
    'Sous-tâche ajoutée.',
  );
}

export async function toggleSubTaskAction(
  taskId: string,
  subTaskId: string,
  isCompleted: boolean,
  formData?: FormData,
): Promise<ActionState> {
  return sendSubTask(
    toggleSubTaskOperation(taskId, subTaskId, isCompleted),
    formData,
    'La sous-tâche n’a pas pu être modifiée.',
  );
}

export async function deleteSubTaskAction(
  taskId: string,
  subTaskId: string,
  formData?: FormData,
): Promise<ActionState> {
  return sendSubTask(
    deleteSubTaskOperation(taskId, subTaskId),
    formData,
    'La sous-tâche n’a pas pu être supprimée.',
  );
}

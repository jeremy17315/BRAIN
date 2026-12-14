'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Task } from '@brain/shared';
import { authenticatedApi, getApiError } from '@/lib/auth';
import type { ActionState } from '@/lib/form-state';

function value(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

function list(input: string): string[] {
  return input
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function iso(input: string): string | undefined {
  return input ? new Date(input).toISOString() : undefined;
}

function payload(formData: FormData, editing: boolean) {
  return {
    title: value(formData, 'title'),
    description: value(formData, 'description'),
    projectId: value(formData, 'projectId') || (editing ? null : undefined),
    priority: value(formData, 'priority') || undefined,
    status: value(formData, 'status') || undefined,
    startDate: iso(value(formData, 'startDate')) ?? (editing ? null : undefined),
    dueDate: iso(value(formData, 'dueDate')) ?? (editing ? null : undefined),
    estimatedMinutes:
      value(formData, 'estimatedMinutes') === ''
        ? undefined
        : Number(value(formData, 'estimatedMinutes')),
    actualMinutes:
      value(formData, 'actualMinutes') === ''
        ? undefined
        : Number(value(formData, 'actualMinutes')),
    position: value(formData, 'position') === '' ? undefined : Number(value(formData, 'position')),
    tags: list(value(formData, 'tags')),
  };
}

export async function saveTaskAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let task: Task;
  try {
    const response = await authenticatedApi(id ? `/tasks/${id}` : '/tasks', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(payload(formData, Boolean(id))),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, "La tâche n'a pas pu être enregistrée."),
      };
    }
    task = (await response.json()) as Task;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/tasks');
  revalidatePath(`/tasks/${task.id}`);
  if (task.project) revalidatePath(`/projects/${task.project.id}`);
  if (!id) redirect(`/tasks/${task.id}`);
  return { status: 'success', message: 'Tâche mise à jour.' };
}

export async function taskStatusAction(id: string, formData: FormData): Promise<void> {
  const response = await authenticatedApi(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: value(formData, 'status') }),
  });
  if (!response.ok)
    throw new Error(await getApiError(response, 'Le statut n’a pas pu être modifié.'));
  const task = (await response.json()) as Task;
  revalidatePath('/tasks');
  revalidatePath(`/tasks/${id}`);
  if (task.project) revalidatePath(`/projects/${task.project.id}`);
}

export async function deleteTaskAction(id: string): Promise<void> {
  const response = await authenticatedApi(`/tasks/${id}`, { method: 'DELETE' });
  if (!response.ok)
    throw new Error(await getApiError(response, 'La tâche n’a pas pu être supprimée.'));
  revalidatePath('/tasks');
  redirect('/tasks');
}

export async function createSubTaskAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const taskId = value(formData, 'taskId');
  try {
    const response = await authenticatedApi(`/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify({ title: value(formData, 'title') }),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, "La sous-tâche n'a pas pu être créée."),
      };
    }
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath('/tasks');
  return { status: 'success', message: 'Sous-tâche ajoutée.' };
}

export async function toggleSubTaskAction(
  taskId: string,
  subTaskId: string,
  isCompleted: boolean,
): Promise<void> {
  const response = await authenticatedApi(`/tasks/${taskId}/subtasks/${subTaskId}`, {
    method: 'PATCH',
    body: JSON.stringify({ isCompleted }),
  });
  if (!response.ok)
    throw new Error(await getApiError(response, 'La sous-tâche n’a pas pu être modifiée.'));
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath('/tasks');
}

export async function deleteSubTaskAction(taskId: string, subTaskId: string): Promise<void> {
  const response = await authenticatedApi(`/tasks/${taskId}/subtasks/${subTaskId}`, {
    method: 'DELETE',
  });
  if (!response.ok)
    throw new Error(await getApiError(response, 'La sous-tâche n’a pas pu être supprimée.'));
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath('/tasks');
}

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Goal, Note, Resource } from '@brain/shared';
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

async function error(response: Response, fallback: string): Promise<ActionState> {
  return { status: 'error', message: await getApiError(response, fallback) };
}

export async function saveNoteAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let note: Note;
  try {
    const response = await authenticatedApi(id ? `/notes/${id}` : '/notes', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({
        title: value(formData, 'title'),
        content: value(formData, 'content'),
        categoryId: value(formData, 'categoryId') || (id ? null : undefined),
        projectId: value(formData, 'projectId') || (id ? null : undefined),
        tags: list(value(formData, 'tags')),
      }),
    });
    if (!response.ok) return error(response, "La note n'a pas pu être enregistrée.");
    note = (await response.json()) as Note;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/notes');
  revalidatePath(`/notes/${note.id}`);
  if (!id) redirect(`/notes/${note.id}`);
  return { status: 'success', message: 'Note enregistrée.' };
}

export async function noteLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete',
): Promise<void> {
  const response = await authenticatedApi(
    `/notes/${id}${operation === 'delete' ? '' : `/${operation}`}`,
    {
      method: operation === 'delete' ? 'DELETE' : 'POST',
    },
  );
  if (!response.ok) throw new Error(await getApiError(response, "L'action sur la note a échoué."));
  revalidatePath('/notes');
  revalidatePath(`/notes/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') redirect('/notes');
}

export async function saveResourceAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let resource: Resource;
  try {
    const response = await authenticatedApi(id ? `/resources/${id}` : '/resources', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({
        type: value(formData, 'type'),
        title: value(formData, 'title'),
        description: value(formData, 'description'),
        url: value(formData, 'url') || (id ? null : undefined),
        categoryId: value(formData, 'categoryId') || (id ? null : undefined),
        projectId: value(formData, 'projectId') || (id ? null : undefined),
      }),
    });
    if (!response.ok) return error(response, "La ressource n'a pas pu être enregistrée.");
    resource = (await response.json()) as Resource;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/resources');
  revalidatePath(`/resources/${resource.id}`);
  if (!id) redirect(`/resources/${resource.id}`);
  return { status: 'success', message: 'Ressource enregistrée.' };
}

export async function resourceLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete',
): Promise<void> {
  const response = await authenticatedApi(
    `/resources/${id}${operation === 'delete' ? '' : `/${operation}`}`,
    {
      method: operation === 'delete' ? 'DELETE' : 'POST',
    },
  );
  if (!response.ok)
    throw new Error(await getApiError(response, "L'action sur la ressource a échoué."));
  revalidatePath('/resources');
  revalidatePath(`/resources/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') redirect('/resources');
}

export async function saveGoalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let goal: Goal;
  try {
    const response = await authenticatedApi(id ? `/goals/${id}` : '/goals', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({
        title: value(formData, 'title'),
        description: value(formData, 'description'),
        categoryId: value(formData, 'categoryId') || (id ? null : undefined),
        startDate: value(formData, 'startDate') || (id ? null : undefined),
        targetDate: value(formData, 'targetDate') || (id ? null : undefined),
        priority: value(formData, 'priority') || undefined,
        status: value(formData, 'status') || undefined,
        progress:
          value(formData, 'progress') === '' ? undefined : Number(value(formData, 'progress')),
        projectIds: formData.getAll('projectIds').map(String),
      }),
    });
    if (!response.ok) return error(response, "L'objectif n'a pas pu être enregistré.");
    goal = (await response.json()) as Goal;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/goals');
  revalidatePath(`/goals/${goal.id}`);
  if (!id) redirect(`/goals/${goal.id}`);
  return { status: 'success', message: 'Objectif enregistré.' };
}

export async function goalLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete',
): Promise<void> {
  const response = await authenticatedApi(
    `/goals/${id}${operation === 'delete' ? '' : `/${operation}`}`,
    {
      method: operation === 'delete' ? 'DELETE' : 'POST',
    },
  );
  if (!response.ok)
    throw new Error(await getApiError(response, "L'action sur l'objectif a échoué."));
  revalidatePath('/goals');
  revalidatePath(`/goals/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') redirect('/goals');
}

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Category, Idea, Project } from '@brain/shared';
import type { ActionState } from '@/lib/form-state';
import {
  lifecycleOperation,
  quickIdeaOperation,
  saveCategoryOperation,
  saveIdeaOperation,
  saveProjectOperation,
  statusOperation,
  transformIdeaOperation,
} from '@/lib/operations';
import { sendOperation } from '@/lib/send-operation';

export async function quickCreateIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const result = await sendOperation(
    quickIdeaOperation(formData),
    formData,
    "L'idée n'a pas pu être enregistrée.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/ideas');
  revalidatePath('/dashboard');
  return { status: 'success', message: 'Idée capturée.' };
}

export async function saveIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = saveIdeaOperation(formData);
  const result = await sendOperation<Idea>(
    request,
    formData,
    "L'idée n'a pas pu être enregistrée.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/ideas');
  revalidatePath(`/ideas/${result.data.id}`);
  revalidatePath('/dashboard');
  if (request.operation === 'create') redirect(`/ideas/${result.data.id}`);
  return { status: 'success', message: 'Idée mise à jour.' };
}

export async function transformIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = transformIdeaOperation(formData);
  const result = await sendOperation<Project>(
    request,
    formData,
    "L'idée n'a pas pu être transformée.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/ideas');
  revalidatePath(`/ideas/${request.resourceId}`);
  revalidatePath('/projects');
  redirect(`/projects/${result.data.id}`);
}

export async function saveProjectAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = saveProjectOperation(formData);
  const result = await sendOperation<Project>(
    request,
    formData,
    "Le projet n'a pas pu être enregistré.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/projects');
  revalidatePath(`/projects/${result.data.id}`);
  if (request.operation === 'create') redirect(`/projects/${result.data.id}`);
  return { status: 'success', message: 'Projet mis à jour.' };
}

export async function updateProjectStatusAction(
  id: string,
  formData: FormData,
): Promise<ActionState> {
  const result = await sendOperation(
    statusOperation('project', id, formData),
    formData,
    'Le statut n’a pas pu être modifié.',
  );
  if (!result.ok) return result.state;
  revalidatePath('/projects');
  revalidatePath(`/projects/${id}`);
  return { status: 'success' };
}

export async function ideaLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete',
  formData?: FormData,
): Promise<ActionState> {
  const result = await sendOperation(
    lifecycleOperation('idea', id, operation),
    formData,
    "L'action sur l'idée a échoué.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/ideas');
  revalidatePath(`/ideas/${id}`);
  revalidatePath('/dashboard');
  revalidatePath('/archives');
  if (operation === 'delete') redirect('/ideas');
  return { status: 'success' };
}

export async function projectLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete' | 'duplicate',
  formData?: FormData,
): Promise<ActionState> {
  const result = await sendOperation<Project>(
    lifecycleOperation('project', id, operation),
    formData,
    "L'action sur le projet a échoué.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/projects');
  revalidatePath(`/projects/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') redirect('/projects');
  if (operation === 'duplicate') redirect(`/projects/${result.data.id}`);
  return { status: 'success' };
}

export async function saveCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = saveCategoryOperation(formData);
  const result = await sendOperation<Category>(
    request,
    formData,
    "La catégorie n'a pas pu être enregistrée.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/categories');
  revalidatePath('/ideas');
  revalidatePath('/projects');
  return {
    status: 'success',
    message:
      request.operation === 'update'
        ? `Catégorie « ${result.data.name} » mise à jour.`
        : `Catégorie « ${result.data.name} » créée.`,
  };
}

export async function deleteCategoryAction(id: string, formData?: FormData): Promise<ActionState> {
  const result = await sendOperation(
    lifecycleOperation('category', id, 'delete'),
    formData,
    'La catégorie n’a pas pu être supprimée.',
  );
  if (!result.ok) return result.state;
  revalidatePath('/categories');
  revalidatePath('/ideas');
  revalidatePath('/projects');
  return { status: 'success' };
}

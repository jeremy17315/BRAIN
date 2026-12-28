'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { SyncRequest } from '@brain/shared';
import type { ActionState } from '@/lib/form-state';
import {
  lifecycleOperation,
  RESOURCE_PATHS,
  saveGoalOperation,
  saveNoteOperation,
  saveResourceOperation,
} from '@/lib/operations';
import { sendOperation } from '@/lib/send-operation';

type KnowledgeType = 'note' | 'resource' | 'goal';
type KnowledgeLifecycle = 'archive' | 'restore' | 'delete';

// Les adresses des pages de ces trois types sont celles de l'API.
async function save(
  request: SyncRequest,
  formData: FormData,
  fallback: string,
  message: string,
): Promise<ActionState> {
  const result = await sendOperation<{ id: string }>(request, formData, fallback);
  if (!result.ok) return result.state;
  const path = RESOURCE_PATHS[request.resourceType];
  revalidatePath(path);
  revalidatePath(`${path}/${result.data.id}`);
  if (request.operation === 'create') redirect(`${path}/${result.data.id}`);
  return { status: 'success', message };
}

async function changeLifecycle(
  type: KnowledgeType,
  id: string,
  operation: KnowledgeLifecycle,
  formData: FormData | undefined,
  fallback: string,
): Promise<ActionState> {
  const result = await sendOperation(lifecycleOperation(type, id, operation), formData, fallback);
  if (!result.ok) return result.state;
  const path = RESOURCE_PATHS[type];
  revalidatePath(path);
  revalidatePath(`${path}/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') redirect(path);
  return { status: 'success' };
}

export async function saveNoteAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return save(
    saveNoteOperation(formData),
    formData,
    "La note n'a pas pu être enregistrée.",
    'Note enregistrée.',
  );
}

export async function noteLifecycleAction(
  id: string,
  operation: KnowledgeLifecycle,
  formData?: FormData,
): Promise<ActionState> {
  return changeLifecycle('note', id, operation, formData, "L'action sur la note a échoué.");
}

export async function saveResourceAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return save(
    saveResourceOperation(formData),
    formData,
    "La ressource n'a pas pu être enregistrée.",
    'Ressource enregistrée.',
  );
}

export async function resourceLifecycleAction(
  id: string,
  operation: KnowledgeLifecycle,
  formData?: FormData,
): Promise<ActionState> {
  return changeLifecycle(
    'resource',
    id,
    operation,
    formData,
    "L'action sur la ressource a échoué.",
  );
}

export async function saveGoalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return save(
    saveGoalOperation(formData),
    formData,
    "L'objectif n'a pas pu être enregistré.",
    'Objectif enregistré.',
  );
}

export async function goalLifecycleAction(
  id: string,
  operation: KnowledgeLifecycle,
  formData?: FormData,
): Promise<ActionState> {
  return changeLifecycle('goal', id, operation, formData, "L'action sur l'objectif a échoué.");
}

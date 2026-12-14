'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Category, Idea, Project } from '@brain/shared';
import { authenticatedApi, getApiError } from '@/lib/auth';
import type { ActionState } from '@/lib/form-state';

function value(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

function list(valueToSplit: string): string[] {
  return valueToSplit
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function ideaPayload(formData: FormData, editing: boolean) {
  return {
    title: value(formData, 'title'),
    description: value(formData, 'description'),
    notes: value(formData, 'notes'),
    categoryId: value(formData, 'categoryId') || (editing ? null : undefined),
    priority: value(formData, 'priority') || undefined,
    status: value(formData, 'status') || undefined,
    tags: list(value(formData, 'tags')),
  };
}

function projectPayload(formData: FormData, editing: boolean) {
  const budget = value(formData, 'budget');
  return {
    name: value(formData, 'name'),
    description: value(formData, 'description'),
    objective: value(formData, 'objective'),
    coverImageUrl: value(formData, 'coverImageUrl') || (editing ? null : undefined),
    categoryId: value(formData, 'categoryId') || (editing ? null : undefined),
    priority: value(formData, 'priority') || undefined,
    status: value(formData, 'status') || undefined,
    startDate: value(formData, 'startDate') || (editing ? null : undefined),
    deadline: value(formData, 'deadline') || (editing ? null : undefined),
    budget: budget === '' ? undefined : Number(budget),
    technologies: list(value(formData, 'technologies')),
    tags: list(value(formData, 'tags')),
  };
}

async function actionError(response: Response, fallback: string): Promise<ActionState> {
  return { status: 'error', message: await getApiError(response, fallback) };
}

export async function quickCreateIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const response = await authenticatedApi('/ideas', {
      method: 'POST',
      body: JSON.stringify({ title: value(formData, 'title') }),
    });
    if (!response.ok) {
      return actionError(response, "L'idée n'a pas pu être enregistrée.");
    }
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/ideas');
  revalidatePath('/dashboard');
  return { status: 'success', message: 'Idée capturée.' };
}

export async function saveIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let idea: Idea;
  try {
    const response = await authenticatedApi(id ? `/ideas/${id}` : '/ideas', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(ideaPayload(formData, Boolean(id))),
    });
    if (!response.ok) {
      return actionError(response, "L'idée n'a pas pu être enregistrée.");
    }
    idea = (await response.json()) as Idea;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }

  revalidatePath('/ideas');
  revalidatePath(`/ideas/${idea.id}`);
  revalidatePath('/dashboard');
  if (!id) {
    redirect(`/ideas/${idea.id}`);
  }
  return { status: 'success', message: 'Idée mise à jour.' };
}

export async function transformIdeaAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let project: Project;
  try {
    const response = await authenticatedApi(`/ideas/${id}/transform`, {
      method: 'POST',
      body: JSON.stringify(projectPayload(formData, false)),
    });
    if (!response.ok) {
      return actionError(response, "L'idée n'a pas pu être transformée.");
    }
    project = (await response.json()) as Project;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }

  revalidatePath('/ideas');
  revalidatePath(`/ideas/${id}`);
  revalidatePath('/projects');
  redirect(`/projects/${project.id}`);
}

export async function saveProjectAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let project: Project;
  try {
    const response = await authenticatedApi(id ? `/projects/${id}` : '/projects', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(projectPayload(formData, Boolean(id))),
    });
    if (!response.ok) {
      return actionError(response, "Le projet n'a pas pu être enregistré.");
    }
    project = (await response.json()) as Project;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }

  revalidatePath('/projects');
  revalidatePath(`/projects/${project.id}`);
  if (!id) {
    redirect(`/projects/${project.id}`);
  }
  return { status: 'success', message: 'Projet mis à jour.' };
}

export async function updateProjectStatusAction(id: string, formData: FormData): Promise<void> {
  const response = await authenticatedApi(`/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: value(formData, 'status') }),
  });
  if (!response.ok) {
    throw new Error(await getApiError(response, 'Le statut n’a pas pu être modifié.'));
  }
  revalidatePath('/projects');
  revalidatePath(`/projects/${id}`);
}

export async function ideaLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete',
): Promise<void> {
  const response = await authenticatedApi(
    `/ideas/${id}${operation === 'delete' ? '' : `/${operation}`}`,
    { method: operation === 'delete' ? 'DELETE' : 'POST' },
  );
  if (!response.ok) {
    throw new Error(await getApiError(response, "L'action sur l'idée a échoué."));
  }
  revalidatePath('/ideas');
  revalidatePath(`/ideas/${id}`);
  revalidatePath('/dashboard');
  revalidatePath('/archives');
  if (operation === 'delete') {
    redirect('/ideas');
  }
}

export async function projectLifecycleAction(
  id: string,
  operation: 'archive' | 'restore' | 'delete' | 'duplicate',
): Promise<void> {
  const response = await authenticatedApi(
    `/projects/${id}${operation === 'delete' ? '' : `/${operation}`}`,
    { method: operation === 'delete' ? 'DELETE' : 'POST' },
  );
  if (!response.ok) {
    throw new Error(await getApiError(response, "L'action sur le projet a échoué."));
  }
  revalidatePath('/projects');
  revalidatePath(`/projects/${id}`);
  revalidatePath('/archives');
  if (operation === 'delete') {
    redirect('/projects');
  }
  if (operation === 'duplicate') {
    const project = (await response.json()) as Project;
    redirect(`/projects/${project.id}`);
  }
}

export async function saveCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let category: Category;
  try {
    const response = await authenticatedApi(id ? `/categories/${id}` : '/categories', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({
        name: value(formData, 'name'),
        color: value(formData, 'color') || undefined,
        icon: value(formData, 'icon') || undefined,
      }),
    });
    if (!response.ok) {
      return actionError(response, "La catégorie n'a pas pu être enregistrée.");
    }
    category = (await response.json()) as Category;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }

  revalidatePath('/categories');
  revalidatePath('/ideas');
  revalidatePath('/projects');
  return {
    status: 'success',
    message: id
      ? `Catégorie « ${category.name} » mise à jour.`
      : `Catégorie « ${category.name} » créée.`,
  };
}

export async function deleteCategoryAction(id: string): Promise<void> {
  const response = await authenticatedApi(`/categories/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(await getApiError(response, 'La catégorie n’a pas pu être supprimée.'));
  }
  revalidatePath('/categories');
  revalidatePath('/ideas');
  revalidatePath('/projects');
}

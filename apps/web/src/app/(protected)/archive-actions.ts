'use server';

import { revalidatePath } from 'next/cache';
import type { ArchiveType } from '@brain/shared';
import { authenticatedApi, getApiError } from '@/lib/auth';

export async function purgeArchiveAction(type: ArchiveType, id: string): Promise<void> {
  const response = await authenticatedApi(`/archives/${type}/${id}?confirm=PERMANENT`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(
      await getApiError(response, "L'archive n'a pas pu être supprimée définitivement."),
    );
  }
  revalidatePath('/archives');
  revalidatePath('/ideas');
  revalidatePath('/projects');
  revalidatePath('/notes');
  revalidatePath('/resources');
  revalidatePath('/goals');
}

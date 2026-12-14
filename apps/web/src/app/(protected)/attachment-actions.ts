'use server';

import { revalidatePath } from 'next/cache';
import { authenticatedApi, getApiError } from '@/lib/auth';

export async function deleteAttachmentAction(id: string): Promise<void> {
  const response = await authenticatedApi(`/attachments/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(await getApiError(response, "La pièce jointe n'a pas pu être supprimée."));
  }
  revalidatePath('/notes', 'layout');
  revalidatePath('/resources', 'layout');
}

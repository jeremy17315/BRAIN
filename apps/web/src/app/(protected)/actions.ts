'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AUTH_ACCESS_COOKIE, AUTH_REFRESH_COOKIE, AUTH_REFRESH_COOKIE_PATH } from '@brain/shared';
import { authenticatedApi, getApiError } from '@/lib/auth';
import type { ActionState } from '@/lib/form-state';

function value(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

export async function updateProfileAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const response = await authenticatedApi('/users/me', {
      method: 'PATCH',
      body: JSON.stringify({
        firstName: value(formData, 'firstName'),
        lastName: value(formData, 'lastName'),
        avatarUrl: value(formData, 'avatarUrl') || null,
        locale: value(formData, 'locale'),
        timezone: value(formData, 'timezone'),
      }),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, 'Le profil n’a pas pu être modifié.'),
      };
    }
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez dans quelques instants.' };
  }

  revalidatePath('/profile');
  revalidatePath('/dashboard');
  return { status: 'success', message: 'Profil mis à jour.' };
}

export async function changePasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const currentPassword = value(formData, 'currentPassword');
  const newPassword = value(formData, 'newPassword');
  const confirmation = value(formData, 'confirmation');

  if (newPassword !== confirmation) {
    return {
      status: 'error',
      message: 'La confirmation ne correspond pas au nouveau mot de passe.',
    };
  }

  try {
    const response = await authenticatedApi('/users/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, 'Le mot de passe n’a pas pu être modifié.'),
      };
    }
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez dans quelques instants.' };
  }

  return {
    status: 'success',
    message: 'Mot de passe modifié. Les autres sessions ont été révoquées.',
  };
}

export async function logoutAction(): Promise<void> {
  try {
    await authenticatedApi('/auth/logout', { method: 'POST', body: '{}' });
  } catch {
    // Les cookies locaux sont effacés même si l'API est temporairement indisponible.
  }

  const cookieStore = await cookies();
  cookieStore.delete({ name: AUTH_ACCESS_COOKIE, path: '/' });
  cookieStore.delete({ name: AUTH_REFRESH_COOKIE, path: AUTH_REFRESH_COOKIE_PATH });
  redirect('/login');
}

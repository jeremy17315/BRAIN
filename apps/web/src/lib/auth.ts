import 'server-only';
import { cache } from 'react';
import { cookies, headers as incomingHeaders } from 'next/headers';
import type { UserProfile } from '@brain/shared';
import { API_BASE_URL } from './api-base';
import { clientIpHeaders } from './client-ip';

export async function authenticatedApi(path: string, init: RequestInit = {}): Promise<Response> {
  const cookieStore = await cookies();
  const headers = new Headers(init.headers);
  headers.set('Cookie', cookieStore.toString());
  for (const [name, value] of Object.entries(clientIpHeaders(await incomingHeaders()))) {
    headers.set(name, value);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
    signal: init.signal ?? AbortSignal.timeout(15_000),
  });
}

export const getCurrentUser = cache(async (): Promise<UserProfile | null> => {
  const response = await authenticatedApi('/users/me');
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error("Le profil n'a pas pu être chargé depuis l'API.");
  }
  return (await response.json()) as UserProfile;
});

export async function getApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) {
      return body.message.join(' ');
    }
    return body.message ?? fallback;
  } catch {
    return fallback;
  }
}

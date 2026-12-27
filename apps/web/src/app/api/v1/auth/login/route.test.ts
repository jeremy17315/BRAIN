import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '@brain/shared';
import { POST } from './route';

const auth: AuthResponse = {
  accessToken: 'access-secret',
  accessTokenExpiresIn: 900,
  refreshToken: 'refresh-secret',
  refreshTokenExpiresIn: 2_592_000,
  user: {
    id: 'user-id',
    email: 'owner@example.com',
    firstName: 'Alex',
    lastName: null,
    avatarUrl: null,
    locale: 'fr-FR',
    timezone: 'UTC',
    lastLoginAt: null,
    createdAt: '2026-12-12T12:00:00.000Z',
    updatedAt: '2026-12-12T12:00:00.000Z',
  },
};

function loginRequest(body: string): Request {
  return new Request('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.7' },
    body,
  });
}

describe('route Web de connexion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('transmet les cookies mais retire les tokens de la réponse JSON', async () => {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    headers.append('Set-Cookie', 'brain_access=access-secret; Path=/; HttpOnly');
    headers.append('Set-Cookie', 'brain_refresh=refresh-secret; Path=/; HttpOnly');
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(auth), { status: 200, headers }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await POST(
      loginRequest(JSON.stringify({ email: auth.user.email, password: 'x' })),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ user: auth.user });
    expect(JSON.stringify(body)).not.toContain('access-secret');
    expect(JSON.stringify(body)).not.toContain('refresh-secret');
    expect(response.headers.get('set-cookie')).toContain('brain_access=access-secret');
    expect(response.headers.get('set-cookie')).toContain('brain_refresh=refresh-secret');
    // L'API limite les essais par visiteur : elle doit connaître son adresse.
    expect(fetchMock.mock.calls[0]?.[1].headers).toHaveProperty('X-Forwarded-For', '203.0.113.7');
  });

  it('refuse un JSON invalide sans appeler l’API', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const response = await POST(loginRequest('{invalid'));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retourne une erreur explicite si l’API est indisponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    const response = await POST(
      loginRequest(JSON.stringify({ email: auth.user.email, password: 'x' })),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      message: 'API indisponible. Vérifiez le service NestJS et réessayez.',
    });
  });
});

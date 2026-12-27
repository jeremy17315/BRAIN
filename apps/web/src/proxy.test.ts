import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { AuthResponse } from '@brain/shared';
import { proxy } from './proxy';

function accessToken(expiresAt: number): string {
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt })).toString('base64url');
  return `header.${payload}.signature`;
}

function refreshResponse(): Response {
  const body: AuthResponse = {
    accessToken: 'new-access',
    accessTokenExpiresIn: 900,
    refreshToken: 'new-refresh',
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
  const headers = new Headers({ 'Content-Type': 'application/json' });
  headers.append('Set-Cookie', 'brain_access=new-access; Path=/; HttpOnly');
  headers.append('Set-Cookie', 'brain_refresh=new-refresh; Path=/; HttpOnly');
  return new Response(JSON.stringify(body), { status: 200, headers });
}

describe('proxy authentification', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('laisse passer un accès non expiré sans appeler le refresh', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const token = accessToken(Math.floor(Date.now() / 1000) + 600);
    const request = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: `brain_access=${token}` },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('redirige vers la connexion sans aucune session', async () => {
    const response = await proxy(new NextRequest('http://localhost:3000/profile'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
  });

  it('renouvelle un accès expiré et transmet les nouveaux cookies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(refreshResponse());
    vi.stubGlobal('fetch', fetchMock);
    const expired = accessToken(Math.floor(Date.now() / 1000) - 60);
    const request = new NextRequest('http://localhost:3000/dashboard', {
      headers: {
        cookie: `brain_access=${expired}; brain_refresh=old-refresh`,
        'x-forwarded-for': '203.0.113.7',
      },
    });

    const response = await proxy(request);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/v1/auth/refresh',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'X-Forwarded-For': '203.0.113.7' }),
      }),
    );
    expect(response.headers.get('set-cookie')).toContain('brain_access=new-access');
    expect(response.headers.get('set-cookie')).toContain('brain_refresh=new-refresh');
    expect(response.headers.get('x-middleware-request-cookie')).toContain(
      'brain_access=new-access',
    );
  });

  it('invalide les cookies lorsque le refresh est refusé', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Session expirée.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const request = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: 'brain_refresh=revoked' },
    });

    const response = await proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('set-cookie')).toContain('brain_refresh=;');
  });

  it('partage un seul renouvellement entre requêtes simultanées', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(refreshResponse()));
    vi.stubGlobal('fetch', fetchMock);
    const open = (path: string) =>
      proxy(
        new NextRequest(`http://localhost:3000${path}`, {
          headers: { cookie: 'brain_refresh=shared-refresh' },
        }),
      );

    const simultaneous = await Promise.all([open('/dashboard'), open('/tasks')]);
    const late = await open('/notes');

    expect(fetchMock).toHaveBeenCalledOnce();
    for (const response of [...simultaneous, late]) {
      expect(response.status).toBe(200);
      expect(response.headers.get('set-cookie')).toContain('brain_refresh=new-refresh');
    }
  });

  it('conserve les cookies lorsque l’API est indisponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const request = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: 'brain_refresh=still-valid' },
    });

    const response = await proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});

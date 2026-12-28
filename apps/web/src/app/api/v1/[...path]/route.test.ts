import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authenticatedApi } from '@/lib/auth';
import { DELETE, GET, POST } from './route';

vi.mock('@/lib/auth', () => ({ authenticatedApi: vi.fn() }));

const api = vi.mocked(authenticatedApi);

function call(handler: typeof POST, method: string, path: string[], search = '') {
  const request = new Request(`http://localhost:3000/api/v1/relais${search}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': 'cle',
      'X-Sync-User': 'u1',
      'X-Autre': 'non',
    },
    body: method === 'POST' ? '{"name":"Projet"}' : undefined,
  });
  return handler(request, { params: Promise.resolve({ path }) });
}

describe('relais /api/v1', () => {
  beforeEach(() => {
    api.mockReset();
    api.mockImplementation(async () => Response.json({ id: 'p1' }, { status: 201 }));
  });

  it('transmet une création de ressource à l’API', async () => {
    const response = await call(POST, 'POST', ['projects']);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: 'p1' });
    const [path, init] = api.mock.calls[0]!;
    expect(path).toBe('/projects');
    expect(init).toMatchObject({
      method: 'POST',
      body: '{"name":"Projet"}',
      headers: {
        'content-type': 'application/json',
        'idempotency-key': 'cle',
        'x-sync-user': 'u1',
      },
    });
    expect(init?.headers).not.toHaveProperty('x-autre');
  });

  it('transmet les sous-chemins, les paramètres et les réponses sans contenu', async () => {
    await call(GET, 'GET', ['calendar', 'events', 'e1'], '?page=2');
    expect(api.mock.calls[0]![0]).toBe('/calendar/events/e1?page=2');

    api.mockResolvedValue(new Response(null, { status: 204 }));
    expect((await call(DELETE, 'DELETE', ['projects', 'p1'])).status).toBe(204);
  });

  it.each([
    [['auth', 'refresh']],
    [['auth', 'login']],
    [['users', 'me', 'password']],
    [['projects', '..', 'auth', 'refresh']],
    [['.', 'auth', 'refresh']],
    [['AUTH', 'refresh']],
  ])('refuse %j sans appeler l’API', async (path) => {
    const response = await call(POST, 'POST', path);

    expect(response.status).toBe(404);
    expect(api).not.toHaveBeenCalled();
  });
});

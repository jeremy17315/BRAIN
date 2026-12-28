import { describe, expect, it, vi } from 'vitest';
import type { SyncOutboxEntry, SyncRequest } from '@brain/shared';
import { keepMine } from './conflicts';
import { flushOutbox } from './flush';
import { buildOutboxEntry, createOperationId } from './outbox';
import { MemorySyncStorage } from './store';

const USER = 'user-1';
const editTask: SyncRequest = {
  operation: 'update',
  resourceType: 'task',
  resourceId: 't1',
  endpoint: '/tasks/t1',
  method: 'PATCH',
  body: { title: 'A' },
  label: 'Modifier la tâche « A »',
};
const createIdea: SyncRequest = {
  operation: 'create',
  resourceType: 'idea',
  resourceId: null,
  endpoint: '/ideas',
  method: 'POST',
  body: { title: 'Idée' },
  label: 'Créer l’idée « Idée »',
};

/** File contenant les requêtes données, dans l'ordre, une par seconde. */
async function queue(...items: [id: string, request: SyncRequest, version?: number][]) {
  const storage = new MemorySyncStorage();
  for (const [index, [id, request, expectedVersion]] of items.entries()) {
    await storage.put(
      buildOutboxEntry(request, {
        id,
        userId: USER,
        expectedVersion,
        now: new Date(Date.UTC(2026, 11, 27, 10, 0, index)),
      }),
    );
  }
  return storage;
}

function server(...responses: (Response | Error)[]) {
  const fetchFn = vi.fn<typeof fetch>(async () => {
    const next = responses.shift();
    if (!next) throw new Error('Appel imprévu.');
    if (next instanceof Error) throw next;
    return next;
  });
  const headers = (call: number) => fetchFn.mock.calls[call]![1]!.headers as Record<string, string>;
  return { fetchFn, headers };
}

const conflict = (serverVersion: number | null) =>
  Response.json(
    { code: 'VERSION_CONFLICT', message: 'Modifié ailleurs.', serverVersion },
    { status: 409 },
  );

async function statuses(storage: MemorySyncStorage) {
  return (await storage.list(USER)).map((entry) => [entry.id, entry.status]);
}

describe('flushOutbox', () => {
  it('rejoue dans l’ordre et retire ce que le serveur a appliqué', async () => {
    const storage = await queue(['e1', createIdea], ['e2', editTask, 4]);
    const { fetchFn, headers } = server(
      Response.json({ id: 'i1', version: 1 }, { status: 201 }),
      Response.json({ id: 't1', version: 5 }),
    );

    const result = await flushOutbox({ storage, userId: USER, fetchFn });

    expect(result).toEqual({ replayed: 2, issue: null });
    expect(await storage.list(USER)).toEqual([]);
    expect(fetchFn.mock.calls.map(([url]) => url)).toEqual(['/api/v1/ideas', '/api/v1/tasks/t1']);
    expect(headers(0)).toEqual({
      'Content-Type': 'application/json',
      'Idempotency-Key': 'e1',
      'x-sync-user': USER,
    });
    expect(headers(1)['If-Match']).toBe('4');
  });

  it('n’entre pas en conflit avec une modification précédente du même appareil', async () => {
    const storage = await queue(['e1', editTask, 3], ['e2', editTask, 3]);
    const { fetchFn, headers } = server(
      Response.json({ id: 't1', version: 4 }),
      Response.json({ id: 't1', version: 5 }),
    );

    await flushOutbox({ storage, userId: USER, fetchFn });

    expect(headers(1)['If-Match']).toBe('4');
    expect(await storage.list(USER)).toEqual([]);
  });

  it('laisse voir une modification faite ailleurs après une action non vérifiée', async () => {
    const archive: SyncRequest = {
      ...editTask,
      operation: 'archive',
      endpoint: '/tasks/t1/archive',
      method: 'POST',
      body: undefined,
    };
    const storage = await queue(['e1', archive, 3], ['e2', editTask, 3]);
    const { fetchFn, headers } = server(Response.json({ id: 't1', version: 8 }), conflict(8));

    await flushOutbox({ storage, userId: USER, fetchFn });

    expect(headers(1)['If-Match']).toBe('3');
    expect(await statuses(storage)).toEqual([['e2', 'conflict']]);
  });

  it('garde le contenu en conflit et retient la suite sur la même ressource', async () => {
    const storage = await queue(['e1', editTask, 3], ['e2', editTask, 3], ['e3', createIdea]);
    const { fetchFn } = server(conflict(7), Response.json({ id: 'i1' }, { status: 201 }));

    const result = await flushOutbox({ storage, userId: USER, fetchFn });

    expect(result).toEqual({ replayed: 1, issue: null });
    expect(await statuses(storage)).toEqual([
      ['e1', 'conflict'],
      ['e2', 'pending'],
    ]);
    const [entry] = await storage.list(USER);
    expect(entry).toMatchObject({ body: { title: 'A' }, serverVersion: 7, expectedVersion: 3 });
  });

  it('applique la version de l’utilisateur quand il la garde, avec les suivantes', async () => {
    const storage = await queue(['e1', editTask, 3], ['e2', editTask, 3]);
    const { fetchFn, headers } = server(
      conflict(7),
      Response.json({ id: 't1', version: 8 }),
      Response.json({ id: 't1', version: 9 }),
    );
    await flushOutbox({ storage, userId: USER, fetchFn });
    await keepMine(storage, (await storage.list(USER))[0] as SyncOutboxEntry);

    await flushOutbox({ storage, userId: USER, fetchFn });

    expect([headers(1)['If-Match'], headers(2)['If-Match']]).toEqual(['7', '8']);
    expect(await storage.list(USER)).toEqual([]);
  });

  it.each([
    ['panne réseau', new TypeError('Failed to fetch'), 'offline'],
    ['API arrêtée', Response.json({ message: 'Indisponible' }, { status: 503 }), 'busy'],
    ['trop de requêtes', Response.json({}, { status: 429 }), 'busy'],
    ['version inconnue', conflict(null), 'busy'],
    ['portail Wi-Fi', new Response('<html>', { headers: { 'Content-Type': 'text/html' } }), 'busy'],
    ['session expirée', Response.json({}, { status: 401 }), 'session'],
    ['autre compte', Response.json({ code: 'SYNC_USER_MISMATCH' }, { status: 403 }), 'session'],
  ])('conserve toute la file : %s', async (_cas, response, issue) => {
    const storage = await queue(['e1', editTask, 1], ['e2', createIdea]);
    const { fetchFn } = server(response);

    expect(await flushOutbox({ storage, userId: USER, fetchFn })).toEqual({ replayed: 0, issue });
    expect(await statuses(storage)).toEqual([
      ['e1', 'pending'],
      ['e2', 'pending'],
    ]);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('signale un refus définitif sans bloquer les autres modifications', async () => {
    const storage = await queue(['e1', createIdea], ['e2', editTask, 1]);
    const { fetchFn } = server(
      Response.json({ message: ['Titre trop long.'] }, { status: 400 }),
      Response.json({ id: 't1', version: 2 }),
    );

    await flushOutbox({ storage, userId: USER, fetchFn });

    const [entry, ...others] = await storage.list(USER);
    expect(entry).toMatchObject({ id: 'e1', status: 'rejected', message: 'Titre trop long.' });
    expect(others).toEqual([]);
  });

  it('considère comme faite la suppression d’un élément déjà supprimé', async () => {
    const remove: SyncRequest = {
      ...editTask,
      operation: 'delete',
      method: 'DELETE',
      body: undefined,
    };
    const storage = await queue(['e1', remove, 2]);
    const { fetchFn } = server(Response.json({ message: 'Introuvable' }, { status: 404 }));

    expect((await flushOutbox({ storage, userId: USER, fetchFn })).replayed).toBe(1);
  });

  it('n’envoie jamais les modifications d’un autre compte', async () => {
    const storage = await queue(['e1', editTask, 1]);
    const { fetchFn } = server();

    await flushOutbox({ storage, userId: 'user-2', fetchFn });

    expect(fetchFn).not.toHaveBeenCalled();
    expect(await storage.list(USER)).toHaveLength(1);
  });
});

describe('createOperationId', () => {
  it('produit une clé acceptée par l’API, avec ou sans HTTPS', () => {
    const accepted = /^[\w-]{8,100}$/;
    expect(createOperationId()).toMatch(accepted);
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(createOperationId()).toMatch(accepted);
    vi.unstubAllGlobals();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { MemorySyncStorage } from './store';
import { buildOutboxEntry, enqueueOutboxEntry } from './outbox';
import { flushOutbox } from './flush';

function okResponse(body: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function conflictResponse(serverVersion: number): Response {
  return new Response(JSON.stringify({ message: 'Conflit', expectedVersion: 1, serverVersion }), {
    status: 409,
  });
}

describe('flushOutbox', () => {
  it('replays entries oldest first and removes them from the outbox on success', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'e1',
      operation: 'create',
      resourceType: 'idea',
      endpoint: '/ideas',
      method: 'POST',
      body: { title: 'A' },
      now: () => '2026-12-14T10:00:00.000Z',
    });
    await enqueueOutboxEntry(storage, {
      id: 'e2',
      operation: 'update',
      resourceType: 'project',
      resourceId: 'p1',
      endpoint: '/projects/p1',
      method: 'PATCH',
      body: { status: 'IN_PROGRESS' },
      expectedVersion: 2,
      now: () => '2026-12-14T10:01:00.000Z',
    });

    const seen: string[] = [];
    const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
      seen.push(`${init.method} ${url}`);
      return okResponse({ id: 'created' });
    });

    const results = await flushOutbox({
      storage,
      apiUrl: '/api/v1',
      fetchFn: fetchFn as typeof fetch,
    });

    expect(results.every((r) => r.status === 'replayed')).toBe(true);
    expect(seen).toEqual(['POST /api/v1/ideas', 'PATCH /api/v1/projects/p1']);
    expect(await storage.listOutbox()).toHaveLength(0);
  });

  it('sends If-Match and Idempotency-Key headers when expectedVersion is set', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'e1',
      operation: 'update',
      resourceType: 'task',
      resourceId: 't1',
      endpoint: '/tasks/t1',
      method: 'PATCH',
      body: { status: 'DONE' },
      expectedVersion: 4,
    });

    const fetchFn = vi.fn(async () => okResponse({ id: 't1' }));
    await flushOutbox({ storage, apiUrl: '/api/v1', fetchFn: fetchFn as typeof fetch });

    const call = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    const init = call[1];
    const headers = init.headers as Record<string, string>;
    expect(headers['If-Match']).toBe('4');
    expect(headers['Idempotency-Key']).toBe('e1');
  });

  it('records a conflict and removes the entry on 409', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'e1',
      operation: 'update',
      resourceType: 'note',
      resourceId: 'n1',
      endpoint: '/notes/n1',
      method: 'PATCH',
      body: { title: 'X' },
      expectedVersion: 1,
    });

    const fetchFn = vi.fn(async () => conflictResponse(3));
    const results = await flushOutbox({
      storage,
      apiUrl: '/api/v1',
      fetchFn: fetchFn as typeof fetch,
      now: () => '2026-12-14T11:00:00.000Z',
    });

    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('conflict');

    const conflicts = await storage.listConflicts();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].serverVersion).toBe(3);
    expect(conflicts[0].expectedVersion).toBe(1);

    // Entry removed from pending after recording the conflict
    expect(await storage.listOutbox()).toHaveLength(0);
  });

  it('keeps the entry and reports failed on network error', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'e1',
      operation: 'delete',
      resourceType: 'resource',
      resourceId: 'r1',
      endpoint: '/resources/r1',
      method: 'DELETE',
      expectedVersion: 1,
    });

    const fetchFn = vi.fn(async () => {
      throw new Error('Failed to fetch');
    });
    const results = await flushOutbox({
      storage,
      apiUrl: '/api/v1',
      fetchFn: fetchFn as typeof fetch,
    });

    expect(results[0].status).toBe('failed');
    expect(await storage.listOutbox()).toHaveLength(1);
    expect(await storage.listConflicts()).toHaveLength(0);
  });

  it('keeps the entry on non-409 server errors', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'e1',
      operation: 'create',
      resourceType: 'category',
      endpoint: '/categories',
      method: 'POST',
      body: { name: 'X' },
    });

    const fetchFn = vi.fn(
      async () => new Response(JSON.stringify({ message: 'Server still down' }), { status: 503 }),
    );
    const results = await flushOutbox({
      storage,
      apiUrl: '/api/v1',
      fetchFn: fetchFn as typeof fetch,
    });

    expect(results[0].status).toBe('failed');
    expect(await storage.listOutbox()).toHaveLength(1);
  });
});

import { describe, expect, it } from 'vitest';
import { buildOutboxEntry, enqueueOutboxEntry, pendingCount } from './outbox';
import { MemorySyncStorage } from './store';

describe('buildOutboxEntry', () => {
  it('builds a stable entry with idempotency id and ISO creation date', () => {
    const entry = buildOutboxEntry({
      operation: 'update',
      resourceType: 'idea',
      resourceId: 'i1',
      endpoint: '/ideas/i1',
      method: 'PATCH',
      body: { title: 'Nouveau titre' },
      expectedVersion: 1,
      now: () => '2026-12-14T10:00:00.000Z',
    });
    expect(entry.operation).toBe('update');
    expect(entry.resourceType).toBe('idea');
    expect(entry.expectedVersion).toBe(1);
    expect(entry.createdAt).toBe('2026-12-14T10:00:00.000Z');
    expect(entry.id).toMatch(/^sync-/);
  });

  it('keeps explicit ids stable (idempotence key is caller-controlled)', () => {
    const a = buildOutboxEntry({
      id: 'client-123',
      operation: 'create',
      resourceType: 'note',
      endpoint: '/notes',
      method: 'POST',
      body: { title: 'N' },
    });
    const b = buildOutboxEntry({
      id: 'client-123',
      operation: 'create',
      resourceType: 'note',
      endpoint: '/notes',
      method: 'POST',
      body: { title: 'N' },
    });
    expect(a.id).toBe('client-123');
    expect(b.id).toBe('client-123');
  });
});

describe('enqueueOutboxEntry', () => {
  it('enqueues an entry and reports the count', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      operation: 'create',
      resourceType: 'project',
      endpoint: '/projects',
      method: 'POST',
      body: { name: 'P' },
    });
    expect(await pendingCount(storage)).toBe(1);
  });

  it('is idempotent: re-enqueuing the same entry id replaces rather than duplicates', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'op-1',
      operation: 'update',
      resourceType: 'goal',
      resourceId: 'g1',
      endpoint: '/goals/g1',
      method: 'PATCH',
      body: { status: 'IN_PROGRESS' },
      expectedVersion: 2,
    });
    await enqueueOutboxEntry(storage, {
      id: 'op-1',
      operation: 'update',
      resourceType: 'goal',
      resourceId: 'g1',
      endpoint: '/goals/g1',
      method: 'PATCH',
      body: { status: 'ACHIEVED' },
      expectedVersion: 3,
    });
    const listed = await storage.listOutbox();
    expect(listed).toHaveLength(1);
    expect(listed[0].body).toEqual({ status: 'ACHIEVED' });
    expect(listed[0].expectedVersion).toBe(3);
  });

  it('lists entries oldest first', async () => {
    const storage = new MemorySyncStorage();
    await enqueueOutboxEntry(storage, {
      id: 'b',
      operation: 'create',
      resourceType: 'task',
      endpoint: '/tasks',
      method: 'POST',
      now: () => '2026-12-14T10:02:00.000Z',
    });
    await enqueueOutboxEntry(storage, {
      id: 'a',
      operation: 'create',
      resourceType: 'task',
      endpoint: '/tasks',
      method: 'POST',
      now: () => '2026-12-14T10:00:00.000Z',
    });
    const listed = await storage.listOutbox();
    expect(listed.map((e) => e.id)).toEqual(['a', 'b']);
  });
});

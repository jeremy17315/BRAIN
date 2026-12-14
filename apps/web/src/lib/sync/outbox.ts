import type { SyncOutboxEntry } from '@brain/shared';
import type { SyncStorage } from './store';

/**
 * Build a sync outbox entry for a pending mutation.
 * The `clientId` is the idempotency key — it is stable for the lifetime of
 * the mutation, so replays never double-apply it.
 */
export function buildOutboxEntry(input: {
  id?: string;
  operation: SyncOutboxEntry['operation'];
  resourceType: SyncOutboxEntry['resourceType'];
  resourceId?: string | null;
  endpoint: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  expectedVersion?: number | null;
  now?: () => string;
}): SyncOutboxEntry {
  return {
    id: input.id ?? `sync-${Math.random().toString(36).slice(2, 12)}-${Date.now().toString(36)}`,
    operation: input.operation,
    resourceType: input.resourceType,
    resourceId: input.resourceId ?? null,
    endpoint: input.endpoint,
    method: input.method,
    body: input.body,
    expectedVersion: input.expectedVersion ?? null,
    createdAt: (input.now ?? (() => new Date().toISOString()))(),
  };
}

/**
 * Enqueue a mutation in the outbox (idempotent: re-enqueuing the same
 * entry id replaces it rather than duplicating it).
 * Returns the entry actually stored.
 */
export async function enqueueOutboxEntry(
  storage: SyncStorage,
  input: Parameters<typeof buildOutboxEntry>[0],
): Promise<SyncOutboxEntry> {
  const entry = buildOutboxEntry(input);
  await storage.putOutbox(entry);
  return entry;
}

/** Pending outbox count (for the offline banner). */
export async function pendingCount(storage: SyncStorage): Promise<number> {
  return storage.pendingCount();
}

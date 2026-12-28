import type { SyncOutboxEntry, SyncRequest } from '@brain/shared';

/** Clé d'idempotence : `randomUUID` n'existe qu'en HTTPS ou sur localhost. */
export function createOperationId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function buildOutboxEntry(
  request: SyncRequest,
  context: { id: string; userId: string; expectedVersion?: number | null; now?: Date },
): SyncOutboxEntry {
  return {
    ...request,
    id: context.id,
    userId: context.userId,
    expectedVersion: context.expectedVersion ?? null,
    serverVersion: null,
    status: 'pending',
    message: null,
    createdAt: (context.now ?? new Date()).toISOString(),
  };
}

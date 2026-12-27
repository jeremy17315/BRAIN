import type { SyncReplayResult, SyncConflict } from '@brain/shared';
import type { SyncStorage } from './store';

/** Base URL for API calls (same-origin BFF proxy by default). */
export const DEFAULT_SYNC_API_URL = '/api/v1';

export interface FlushOptions {
  storage: SyncStorage;
  apiUrl?: string;
  fetchFn?: typeof fetch;
  now?: () => string;
  /** Override for conflict message enrichment (kept for UI). */
  onConflict?: (conflict: SyncConflict) => void;
}

function resolveUrl(apiUrl: string, endpoint: string): string {
  const base = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
}

async function readServerVersion(response: Response): Promise<number | null> {
  try {
    const body = (await response.json()) as { serverVersion?: unknown };
    const value = Number(body?.serverVersion);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * Replay the pending outbox entries, oldest first.
 *
 * Outcomes per entry:
 * - `replayed` : server acknowledged (2xx) → entry removed;
 * - `conflict` : 409 → the mutation is not replayable as-is; a conflict
 *   record is stored and the entry removed so the UI can surface it;
 * - `failed`   : other error or network failure → entry kept for retry.
 *
 * Never throws — the sync layer must not break the caller.
 */
export async function flushOutbox(options: FlushOptions): Promise<SyncReplayResult[]> {
  const {
    storage,
    apiUrl = DEFAULT_SYNC_API_URL,
    fetchFn = fetch,
    now = () => new Date().toISOString(),
    onConflict,
  } = options;
  const pending = await storage.listOutbox();
  const results: SyncReplayResult[] = [];

  for (const entry of pending) {
    const headers: Record<string, string> = {
      'Idempotency-Key': entry.id,
      'Content-Type': 'application/json',
    };
    if (entry.expectedVersion !== null) {
      headers['If-Match'] = String(entry.expectedVersion);
    }
    try {
      const response = await fetchFn(resolveUrl(apiUrl, entry.endpoint), {
        method: entry.method,
        headers,
        body: entry.method === 'DELETE' ? undefined : JSON.stringify(entry.body ?? {}),
      });

      if (response.ok) {
        await storage.removeOutbox(entry.id);
        results.push({ outboxEntryId: entry.id, status: 'replayed' });
        continue;
      }
      if (response.status === 409) {
        const serverVersion = await readServerVersion(response);
        const conflict: SyncConflict = {
          outboxEntryId: entry.id,
          resourceType: entry.resourceType,
          resourceId: entry.resourceId,
          expectedVersion: entry.expectedVersion,
          serverVersion,
          message: `Conflit de version : version attendue ${entry.expectedVersion}, serveur ${serverVersion ?? '?'}.`,
          detectedAt: now(),
        };
        await storage.addConflict(conflict);
        onConflict?.(conflict);
        await storage.removeOutbox(entry.id);
        results.push({ outboxEntryId: entry.id, status: 'conflict', message: conflict.message });
        continue;
      }
      results.push({
        outboxEntryId: entry.id,
        status: 'failed',
        message: `HTTP ${response.status} sur ${entry.method} ${entry.endpoint}.`,
      });
    } catch (cause) {
      results.push({
        outboxEntryId: entry.id,
        status: 'failed',
        message: cause instanceof Error ? cause.message : 'Réseau indisponible.',
      });
    }
  }

  return results;
}

/** Quick summary used by the offline banner. */
export async function syncSummary(storage: SyncStorage) {
  const [pending, conflicts] = await Promise.all([storage.pendingCount(), storage.listConflicts()]);
  return { pending, conflicts: conflicts.length };
}

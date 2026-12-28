import { SYNC_USER_HEADER, SYNC_USER_MISMATCH_CODE, VERSION_CONFLICT_CODE } from '@brain/shared';
import type { SyncOutboxEntry } from '@brain/shared';
import { rebaseFollowers, sameResource } from './conflicts';
import type { SyncStorage } from './store';

/** Relais same-origin : `src/app/api/v1/[...path]/route.ts`. */
export const SYNC_API_URL = '/api/v1';
const REQUEST_TIMEOUT_MS = 20_000;

/**
 * Raison d'un rejeu interrompu, le reste de la file étant conservé :
 * - `offline` : serveur injoignable ;
 * - `busy` : serveur joignable mais incapable de répondre pour l'instant ;
 * - `session` : l'utilisateur doit se reconnecter.
 */
export type SyncIssue = 'offline' | 'busy' | 'session';

export interface FlushResult {
  replayed: number;
  issue: SyncIssue | null;
}

interface FlushOptions {
  storage: SyncStorage;
  userId: string;
  fetchFn?: typeof fetch;
}

type Outcome =
  | { type: 'applied'; version: number | null }
  | { type: 'conflict'; serverVersion: number; message: string }
  | { type: 'rejected'; message: string }
  | { type: 'stopped'; issue: SyncIssue };

interface ApiBody {
  code?: string;
  message?: string | string[];
  version?: number;
  serverVersion?: number | null;
}

async function readBody(response: Response): Promise<ApiBody> {
  try {
    return ((await response.json()) as ApiBody | null) ?? {};
  } catch {
    return {};
  }
}

async function interpret(entry: SyncOutboxEntry, response: Response): Promise<Outcome> {
  const { status } = response;
  if (status === 204) return { type: 'applied', version: null };
  // Un portail Wi-Fi répond « 200 » avec sa propre page : ce n'est pas un accusé de réception.
  const isJson = response.headers.get('Content-Type')?.includes('application/json') ?? false;
  if (!isJson) return { type: 'stopped', issue: 'busy' };

  const body = await readBody(response);
  if (response.ok) return { type: 'applied', version: body.version ?? null };
  if (status === 401 || body.code === SYNC_USER_MISMATCH_CODE) {
    return { type: 'stopped', issue: 'session' };
  }
  if (status === 408 || status === 425 || status === 429 || status >= 500) {
    return { type: 'stopped', issue: 'busy' };
  }
  if (status === 404 && entry.method === 'DELETE') return { type: 'applied', version: null };

  const message = Array.isArray(body.message) ? body.message.join(' ') : body.message;
  if (status === 409 && body.code === VERSION_CONFLICT_CODE) {
    return typeof body.serverVersion === 'number'
      ? { type: 'conflict', serverVersion: body.serverVersion, message: message ?? '' }
      : { type: 'stopped', issue: 'busy' };
  }
  return { type: 'rejected', message: message ?? `Refusée par le serveur (${status}).` };
}

async function send(entry: SyncOutboxEntry, fetchFn: typeof fetch): Promise<Outcome> {
  let response: Response;
  try {
    response = await fetchFn(`${SYNC_API_URL}${entry.endpoint}`, {
      method: entry.method,
      headers: {
        'Idempotency-Key': entry.id,
        [SYNC_USER_HEADER]: entry.userId,
        ...(entry.expectedVersion === null ? {} : { 'If-Match': String(entry.expectedVersion) }),
        ...(entry.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: entry.body ? JSON.stringify(entry.body) : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { type: 'stopped', issue: 'offline' };
  }
  return interpret(entry, response);
}

/** Une modification attend que le conflit qui la précède sur la même ressource soit tranché. */
function isBlocked(entry: SyncOutboxEntry, earlier: SyncOutboxEntry[]): boolean {
  return (
    entry.expectedVersion !== null &&
    earlier.some((other) => other.status === 'conflict' && sameResource(other, entry))
  );
}

/**
 * Rejoue les modifications en attente, de la plus ancienne à la plus récente.
 *
 * Une entrée n'est retirée que si le serveur confirme l'avoir appliquée. En cas
 * de conflit ou de refus, elle reste dans la file avec son contenu : c'est à
 * l'utilisateur de décider.
 */
export async function flushOutbox({
  storage,
  userId,
  fetchFn = fetch,
}: FlushOptions): Promise<FlushResult> {
  let replayed = 0;
  for (;;) {
    // Relue à chaque tour : l'utilisateur a pu ajouter ou retirer une entrée entre-temps.
    const entries = await storage.list(userId);
    const entry = entries.find(
      (candidate, index) =>
        candidate.status === 'pending' && !isBlocked(candidate, entries.slice(0, index)),
    );
    if (!entry) return { replayed, issue: null };

    const outcome = await send(entry, fetchFn);
    if (outcome.type === 'stopped') return { replayed, issue: outcome.issue };
    if (outcome.type === 'applied') {
      const { version } = outcome;
      // Plus d'un cran d'écart : quelqu'un d'autre a modifié la ressource, le conflit est réel.
      if (
        version !== null &&
        entry.expectedVersion !== null &&
        version <= entry.expectedVersion + 1
      ) {
        await rebaseFollowers(storage, entry, version);
      }
      await storage.remove(entry.id);
      replayed += 1;
    } else {
      await storage.update(entry.id, {
        status: outcome.type,
        message: outcome.message,
        serverVersion: outcome.type === 'conflict' ? outcome.serverVersion : null,
      });
    }
  }
}

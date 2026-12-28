import { SYNC_USER_HEADER } from '@brain/shared';
import type { SyncResourceType } from '@brain/shared';
import { authenticatedApi } from '@/lib/auth';

/**
 * Proxy same-origin vers l'API BRAIN (BFF minimale).
 *
 * Sert les mutations rejouées par la file d'attente hors ligne
 * (`src/lib/sync/flush.ts`) : le navigateur appelle /api/v1/** sans connaître
 * l'URL de l'API. L'authentification reste celle de la session Next
 * (cookies brain_access / brain_refresh) — le navigateur n'envoie pas de
 * token, l'API valide les cookies comme pour les server components.
 *
 * Seules les ressources synchronisables passent. `/auth/*` doit rester exclu :
 * sa réponse contient les tokens, que le navigateur ne doit jamais pouvoir lire.
 */

type RouteContext = { params: Promise<{ path: string[] }> };

/** Premier segment d'URL de chaque `SyncResourceType` de `@brain/shared`. */
const RELAYED_RESOURCES: Record<SyncResourceType, string> = {
  idea: 'ideas',
  project: 'projects',
  task: 'tasks',
  goal: 'goals',
  note: 'notes',
  resource: 'resources',
  category: 'categories',
  reminder: 'reminders',
  calendarEvent: 'calendar',
};
const FORWARDED_HEADERS = ['content-type', 'if-match', 'idempotency-key', SYNC_USER_HEADER];
const RELAYED_ROOTS = new Set(Object.values(RELAYED_RESOURCES));

/** Chemin à appeler sur l'API, ou `null` si le relais doit le refuser. */
function relayedPath(segments: string[]): string | null {
  const [root] = segments;
  if (!root || !RELAYED_ROOTS.has(root)) return null;
  // `fetch` résout les segments « .. » : `projects/../auth` viserait `/auth`.
  if (segments.some((segment) => segment === '.' || segment === '..')) return null;
  return `/${segments.map(encodeURIComponent).join('/')}`;
}

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const apiPath = relayedPath(path);
  if (!apiPath) {
    return Response.json({ message: 'Ressource introuvable.' }, { status: 404 });
  }
  const search = new URL(request.url).search;
  try {
    const upstream = await authenticatedApi(`${apiPath}${search}`, {
      method: request.method,
      headers: Object.fromEntries(
        [...request.headers.entries()].filter(([name]) =>
          FORWARDED_HEADERS.includes(name.toLowerCase()),
        ),
      ),
      body:
        request.method === 'POST' ||
        request.method === 'PATCH' ||
        request.method === 'PUT' ||
        request.method === 'DELETE'
          ? await request.text()
          : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json' },
    });
  } catch {
    return Response.json({ message: 'API indisponible. Réessayez plus tard.' }, { status: 503 });
  }
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}
export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}
export async function PUT(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}
export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_ACCESS_COOKIE, AUTH_REFRESH_COOKIE, AUTH_REFRESH_COOKIE_PATH } from '@brain/shared';
import type { AuthResponse } from '@brain/shared';
import { API_BASE_URL } from '@/lib/api-base';
import { clientIpHeaders } from '@/lib/client-ip';

function isExpired(token: string): boolean {
  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) {
      return true;
    }
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    // Ce décodage sert uniquement à décider du refresh ; NestJS vérifie la signature.
    return typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

interface RefreshedSession {
  accessToken: string;
  refreshToken: string;
  setCookies: string[];
}

// Le refresh token est à usage unique : sans partage, deux requêtes simultanées
// (onglets, préchargements) se le disputent et la perdante déconnecte l'utilisateur.
// Mémoire locale au processus : entre plusieurs serveurs, l'API prend le relais
// (`AuthService.refresh` redonne le même jeton pendant 30 secondes).
const REFRESH_SHARE_MS = 10_000;
const sharedRefreshes = new Map<string, Promise<RefreshedSession | null>>();

/** Renvoie `null` si l'API refuse la session, et lève une erreur si elle est indisponible. */
async function requestRefresh(
  refreshToken: string,
  incoming: Headers,
): Promise<RefreshedSession | null> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: {
      ...clientIpHeaders(incoming),
      Cookie: `${AUTH_REFRESH_COOKIE}=${refreshToken}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Renouvellement de session impossible (${response.status}).`);
  }
  const auth = (await response.json()) as AuthResponse;
  return {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    setCookies: response.headers.getSetCookie(),
  };
}

function refreshSession(refreshToken: string, incoming: Headers): Promise<RefreshedSession | null> {
  const shared = sharedRefreshes.get(refreshToken);
  if (shared) {
    return shared;
  }
  const pending = requestRefresh(refreshToken, incoming);
  sharedRefreshes.set(refreshToken, pending);
  const forget = () => sharedRefreshes.delete(refreshToken);
  pending.then((session) => {
    if (session) {
      setTimeout(forget, REFRESH_SHARE_MS);
    } else {
      forget();
    }
  }, forget);
  return pending;
}

/** Rejeu d'une modification hors ligne : `fetch` attend un statut, pas la page de connexion. */
function isRelay(request: NextRequest): boolean {
  return request.nextUrl.pathname.startsWith('/api/v1/');
}

function loginRedirect(request: NextRequest): NextResponse {
  return NextResponse.redirect(new URL('/login', request.url));
}

function endSession(request: NextRequest): NextResponse {
  const response = isRelay(request)
    ? NextResponse.json({ message: 'Session expirée.' }, { status: 401 })
    : loginRedirect(request);
  response.cookies.set({ name: AUTH_ACCESS_COOKIE, value: '', path: '/', maxAge: 0 });
  response.cookies.set({
    name: AUTH_REFRESH_COOKIE,
    value: '',
    path: AUTH_REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
  return response;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const accessToken = request.cookies.get(AUTH_ACCESS_COOKIE)?.value;
  if (accessToken && !isExpired(accessToken)) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(AUTH_REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return endSession(request);
  }

  try {
    const session = await refreshSession(refreshToken, request.headers);
    if (!session) {
      return endSession(request);
    }

    const requestHeaders = new Headers(request.headers);
    const requestCookies = new Map(
      request.cookies.getAll().map((cookie) => [cookie.name, cookie.value]),
    );
    requestCookies.set(AUTH_ACCESS_COOKIE, session.accessToken);
    requestCookies.set(AUTH_REFRESH_COOKIE, session.refreshToken);
    requestHeaders.set(
      'Cookie',
      Array.from(requestCookies, ([name, value]) => `${name}=${value}`).join('; '),
    );

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    for (const cookie of session.setCookies) {
      response.headers.append('Set-Cookie', cookie);
    }
    return response;
  } catch {
    // API indisponible : les cookies sont conservés, la session reste valable à son retour.
    return isRelay(request)
      ? NextResponse.json({ message: 'API indisponible. Réessayez plus tard.' }, { status: 503 })
      : loginRedirect(request);
  }
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/ideas/:path*',
    '/projects/:path*',
    '/categories/:path*',
    '/tasks/:path*',
    '/calendar/:path*',
    '/notes/:path*',
    '/resources/:path*',
    '/goals/:path*',
    '/archives/:path*',
    '/reminders/:path*',
    '/search/:path*',
    '/activities/:path*',
    '/api/attachments/:id/download',
    // Tout le relais sauf la connexion, qui n'a pas encore de session.
    '/api/v1/((?!auth/).*)',
  ],
};

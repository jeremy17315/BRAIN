import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_ACCESS_COOKIE, AUTH_REFRESH_COOKIE, AUTH_REFRESH_COOKIE_PATH } from '@brain/shared';
import type { AuthResponse } from '@brain/shared';
import { API_BASE_URL } from '@/lib/api-base';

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

function loginRedirect(request: NextRequest): NextResponse {
  const response = NextResponse.redirect(new URL('/login', request.url));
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
    return loginRedirect(request);
  }

  try {
    const apiResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        Cookie: `${AUTH_REFRESH_COOKIE}=${refreshToken}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!apiResponse.ok) {
      return loginRedirect(request);
    }

    const auth = (await apiResponse.json()) as AuthResponse;
    const requestHeaders = new Headers(request.headers);
    const requestCookies = new Map(
      request.cookies.getAll().map((cookie) => [cookie.name, cookie.value]),
    );
    requestCookies.set(AUTH_ACCESS_COOKIE, auth.accessToken);
    requestCookies.set(AUTH_REFRESH_COOKIE, auth.refreshToken);
    requestHeaders.set(
      'Cookie',
      Array.from(requestCookies, ([name, value]) => `${name}=${value}`).join('; '),
    );

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    for (const cookie of apiResponse.headers.getSetCookie()) {
      response.headers.append('Set-Cookie', cookie);
    }
    return response;
  } catch {
    return loginRedirect(request);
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
  ],
};

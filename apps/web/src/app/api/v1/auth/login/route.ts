import { NextResponse } from 'next/server';
import type { AuthResponse } from '@brain/shared';
import { API_BASE_URL } from '@/lib/api-base';
import { clientIpHeaders } from '@/lib/client-ip';

export async function POST(request: Request): Promise<NextResponse> {
  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ message: 'Requête JSON invalide.' }, { status: 400 });
  }

  try {
    const apiResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...clientIpHeaders(request.headers) },
      body: JSON.stringify(credentials),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await apiResponse.json()) as AuthResponse | { message: string | string[] };
    const response = apiResponse.ok
      ? NextResponse.json({ user: (body as AuthResponse).user })
      : NextResponse.json(body, { status: apiResponse.status });

    for (const cookie of apiResponse.headers.getSetCookie()) {
      response.headers.append('Set-Cookie', cookie);
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: 'API indisponible. Vérifiez le service NestJS et réessayez.' },
      { status: 503 },
    );
  }
}

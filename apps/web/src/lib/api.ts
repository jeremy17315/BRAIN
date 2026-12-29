import 'server-only';
import type { LiveHealthResponse, ReadyHealthResponse } from '@brain/shared';
import { API_BASE_URL } from './api-base';
import { clientIpHeaders } from './client-ip';

export interface FoundationStatus {
  api: LiveHealthResponse | null;
  database: ReadyHealthResponse['database'] | 'unknown';
}

async function request<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: clientIpHeaders(new Headers()),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getFoundationStatus(): Promise<FoundationStatus> {
  const [api, readiness] = await Promise.all([
    request<LiveHealthResponse>('/health/live'),
    request<ReadyHealthResponse>('/health/ready'),
  ]);

  return {
    api: api?.status === 'ok' ? api : null,
    database: readiness?.database ?? 'unknown',
  };
}

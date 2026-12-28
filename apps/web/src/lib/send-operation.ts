import 'server-only';
import type { SyncRequest } from '@brain/shared';
import { authenticatedApi, getApiError } from './auth';
import type { ActionState } from './form-state';
import { OPERATION_ID_FIELD } from './operations';

export type OperationResult<T> = { ok: true; data: T } | { ok: false; state: ActionState };

/**
 * Envoie une modification à l'API depuis une Server Action, avec la clé
 * d'idempotence du navigateur : s'il ne reçoit pas la réponse et rejoue la
 * modification plus tard, l'API ne l'appliquera pas une seconde fois.
 */
export async function sendOperation<T = undefined>(
  request: SyncRequest,
  formData: FormData | undefined,
  fallback: string,
): Promise<OperationResult<T>> {
  const operationId = formData?.get(OPERATION_ID_FIELD);
  try {
    const response = await authenticatedApi(request.endpoint, {
      method: request.method,
      headers:
        typeof operationId === 'string' && operationId ? { 'Idempotency-Key': operationId } : {},
      body: request.body ? JSON.stringify(request.body) : undefined,
    });
    if (!response.ok) {
      return {
        ok: false,
        state: { status: 'error', message: await getApiError(response, fallback) },
      };
    }
    return { ok: true, data: (response.status === 204 ? undefined : await response.json()) as T };
  } catch {
    return {
      ok: false,
      state: { status: 'error', message: 'API indisponible. Réessayez.', unreachable: true },
    };
  }
}

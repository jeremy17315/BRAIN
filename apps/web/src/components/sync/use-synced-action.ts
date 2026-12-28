'use client';

import { useState } from 'react';
import { unstable_rethrow } from 'next/navigation';
import type { SyncRequest } from '@brain/shared';
import type { ActionState } from '@/lib/form-state';
import { OPERATION_ID_FIELD } from '@/lib/operations';
import { createOperationId, sameResource } from '@/lib/sync';
import { isUnreachable, NOT_STORED, ONLINE_ONLY } from './unreachable';
import { useSync } from './sync-provider';

interface SyncedActionOptions {
  action: (formData: FormData) => Promise<ActionState | void>;
  /** Appel de l'API équivalent à `action`. Absent : l'action exige une connexion. */
  operation?: SyncRequest;
  version?: number;
}

/** Équivalent de `useSyncedForm` pour un bouton sans champ à remplir. */
export function useSyncedAction({ action, operation, version }: SyncedActionOptions) {
  const { entries, enqueue, refreshOfflineCopy } = useSync();
  const [error, setError] = useState<string | null>(null);

  const isQueued =
    operation !== undefined &&
    entries.some(
      (entry) =>
        entry.status === 'pending' &&
        entry.method === operation.method &&
        entry.endpoint === operation.endpoint,
    );

  async function submit(formData: FormData): Promise<void> {
    const id = createOperationId();
    formData.set(OPERATION_ID_FIELD, id);
    setError(null);

    const mustQueue = operation && entries.some((entry) => sameResource(entry, operation));
    if (!mustQueue) {
      try {
        const result = await action(formData);
        if (!result?.unreachable) {
          if (result?.status === 'error') setError(result.message ?? 'L’action a échoué.');
          else refreshOfflineCopy();
          return;
        }
      } catch (cause) {
        unstable_rethrow(cause);
        if (!isUnreachable(cause)) throw cause;
      }
    }

    if (!operation) {
      setError(ONLINE_ONLY.message!);
      return;
    }
    const stored = await enqueue(operation, { id, expectedVersion: version ?? null });
    if (!stored) setError(NOT_STORED.message!);
  }

  return { submit, error, isQueued };
}

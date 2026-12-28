'use client';

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { unstable_rethrow } from 'next/navigation';
import type { SyncOutboxEntry, SyncRequest } from '@brain/shared';
import { initialActionState, type ActionState } from '@/lib/form-state';
import { OPERATION_ID_FIELD, toFormData, type FormFields } from '@/lib/operations';
import { bodyToFields, changedFields, createOperationId, sameResource } from '@/lib/sync';
import { isUnreachable, NOT_STORED, ONLINE_ONLY } from './unreachable';
import { useSync } from './sync-provider';

interface SyncedFormOptions {
  action: (previousState: ActionState, formData: FormData) => Promise<ActionState>;
  /** Appel de l'API équivalent à `action`. Absent : le formulaire exige une connexion. */
  operation?: (formData: FormData) => SyncRequest;
  /** Valeurs initiales d'un formulaire de modification. Absent : création. */
  fields?: FormFields;
  version?: number;
}

/** Affiche des valeurs dans un formulaire non contrôlé. */
function fillForm(form: HTMLFormElement, fields: FormFields): void {
  for (const [name, value] of Object.entries(fields)) {
    const element = form.elements.namedItem(name);
    if (element instanceof HTMLInputElement && element.type === 'checkbox') {
      element.checked = value === true;
    } else if (element instanceof HTMLSelectElement && element.multiple) {
      for (const option of element.options) {
        option.selected = Array.isArray(value) && value.includes(option.value);
      }
    } else if (
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement
    ) {
      element.value = String(value);
    }
  }
}

function queuedFeedback(state: ActionState, entries: SyncOutboxEntry[]): ActionState {
  if (!state.queuedId) return state;
  const entry = entries.find((candidate) => candidate.id === state.queuedId);
  // Envoyée ou abandonnée depuis : le message n'a plus lieu d'être.
  if (!entry) return initialActionState;
  if (entry.status !== 'pending') {
    return { status: 'error', message: entry.message ?? 'Cette modification a été refusée.' };
  }
  return state;
}

/**
 * `useActionState` pour les formulaires : envoie la modification au serveur ou,
 * s'il est injoignable, la garde sur l'appareil pour l'envoyer plus tard.
 */
export function useSyncedForm({ action, operation, fields, version }: SyncedFormOptions) {
  const { entries, ready, enqueue, refreshOfflineCopy } = useSync();
  const formRef = useRef<HTMLFormElement>(null);
  const isEditing = fields !== undefined;

  // Dernier état connu du formulaire : seuls les écarts avec lui sont mis en attente.
  const [initialRequest] = useState(() =>
    fields && operation ? operation(toFormData(fields)) : null,
  );
  const baseline = useRef<Record<string, unknown>>(initialRequest?.body ?? {});
  const isFilled = useRef(false);

  // Page rouverte hors ligne depuis le cache : elle affiche d'anciennes valeurs,
  // il faut y reporter les modifications déjà en attente.
  useEffect(() => {
    if (!ready || isFilled.current) return;
    isFilled.current = true;
    if (!initialRequest || !formRef.current) return;
    for (const entry of entries) {
      if (
        entry.status === 'pending' &&
        entry.method === 'PATCH' &&
        entry.endpoint === initialRequest.endpoint &&
        entry.body
      ) {
        fillForm(formRef.current, bodyToFields(entry.body));
        baseline.current = { ...baseline.current, ...entry.body };
      }
    }
  }, [entries, initialRequest, ready]);

  async function submit(previousState: ActionState, formData: FormData): Promise<ActionState> {
    const id = createOperationId();
    formData.set(OPERATION_ID_FIELD, id);
    const request = operation?.(formData);

    // Une modification de cette ressource attend déjà : passer devant créerait un conflit.
    const mustQueue = request && entries.some((entry) => sameResource(entry, request));
    if (!mustQueue) {
      try {
        const result = await action(previousState, formData);
        if (!result.unreachable) {
          if (result.status === 'success') {
            baseline.current = request?.body ?? {};
            refreshOfflineCopy();
          }
          return result;
        }
      } catch (error) {
        unstable_rethrow(error);
        if (!isUnreachable(error)) throw error;
      }
    }

    if (!request) return ONLINE_ONLY;
    const body = isEditing
      ? changedFields(baseline.current, request.body ?? {})
      : (request.body ?? {});
    if (isEditing && Object.keys(body).length === 0) {
      return { status: 'success', message: 'Aucune modification à enregistrer.' };
    }
    const stored = await enqueue({ ...request, body }, { id, expectedVersion: version ?? null });
    if (!stored) return NOT_STORED;
    baseline.current = { ...baseline.current, ...body };
    return {
      status: 'success',
      message:
        'Enregistré sur cet appareil. L’envoi se fera automatiquement au retour de la connexion.',
      queuedId: id,
    };
  }

  const [state, formAction, pending] = useActionState(submit, initialActionState);

  useEffect(() => {
    if (state.status === 'success' && !isEditing) formRef.current?.reset();
  }, [state, isEditing]);

  // Sans `preventDefault`, React viderait le formulaire après l'envoi, même en cas d'erreur.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return {
    state: queuedFeedback(state, entries),
    pending,
    formProps: { ref: formRef, action: formAction, onSubmit },
  };
}

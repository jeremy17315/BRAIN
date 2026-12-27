'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { CloudOff, RefreshCw } from 'lucide-react';
import { getSyncStorage, flushOutbox, syncSummary } from '@/lib/sync';
import { Badge } from '@/components/ui/badge';

function subscribeToNetwork(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

const EMPTY_SUMMARY = { pending: 0, conflicts: 0 };

/** Storage can be unavailable (private browsing): the banner then shows nothing. */
async function readSummary(): Promise<typeof EMPTY_SUMMARY> {
  try {
    return await syncSummary(getSyncStorage());
  } catch {
    return EMPTY_SUMMARY;
  }
}

/**
 * Offline/sync status banner.
 * - offline: warns that changes are not saved (Server Actions do not go
 *   through the outbox yet, see docs/pwa-sync.md);
 * - online with pending entries: shows a dismissible retry hint.
 * The banner floats at the bottom so that it never hides the sidebar or the
 * mobile header.
 */
export function OfflineBanner() {
  const isOffline = useSyncExternalStore(
    subscribeToNetwork,
    () => !navigator.onLine,
    () => false,
  );
  const [{ pending, conflicts }, setSummary] = useState(EMPTY_SUMMARY);
  const [dismissed, setDismissed] = useState(false);

  const flush = useCallback(async () => {
    try {
      await flushOutbox({ storage: getSyncStorage() });
    } finally {
      setSummary(await readSummary());
    }
  }, []);

  useEffect(() => {
    void readSummary().then(setSummary);

    const onOffline = () => {
      // A new outage must be announced even if the previous one was dismissed.
      setDismissed(false);
      void readSummary().then(setSummary);
    };
    window.addEventListener('online', flush);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', flush);
      window.removeEventListener('offline', onOffline);
    };
  }, [flush]);

  if (dismissed || (!isOffline && pending === 0 && conflicts === 0)) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg sm:left-auto sm:max-w-md"
    >
      <div className="flex items-center gap-2">
        <CloudOff className="size-4 shrink-0" />
        <span>
          {isOffline
            ? 'Vous êtes hors ligne : vos modifications ne seront pas enregistrées.'
            : 'Des modifications sont en attente de synchronisation.'}
        </span>
        {pending > 0 ? <Badge variant="secondary">{pending} en attente</Badge> : null}
        {conflicts > 0 ? (
          <Badge variant="outline" className="text-amber-700">
            {conflicts} conflit{conflicts > 1 ? 's' : ''}
          </Badge>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        {!isOffline && pending > 0 ? (
          <button
            type="button"
            onClick={flush}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-2.5 py-1 text-xs font-medium hover:bg-amber-200"
          >
            <RefreshCw className="size-3" />
            Réessayer
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fermer l’avertissement"
          className="rounded-md px-2 py-1 text-xs text-amber-700 hover:bg-amber-100"
        >
          Fermer
        </button>
      </div>
    </div>
  );
}

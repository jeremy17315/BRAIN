'use client';

import { useCallback, useEffect, useState } from 'react';
import { CloudOff, RefreshCw } from 'lucide-react';
import { getSyncStorage, flushOutbox, syncSummary } from '@/lib/sync';
import { Badge } from '@/components/ui/badge';

/**
 * Offline/sync status banner.
 * - offline: shows the pending count and flushes the outbox on recovery;
 * - online with pending entries: shows a dismissible retry hint.
 * The banner is intentionally non-blocking: the app keeps working online.
 */
export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [pending, setPending] = useState(0);
  const [conflicts, setConflicts] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const summary = await syncSummary(getSyncStorage());
      setPending(summary.pending);
      setConflicts(summary.conflicts);
    } catch {
      setPending(0);
      setConflicts(0);
    }
  }, []);

  const flush = useCallback(async () => {
    try {
      await flushOutbox({ storage: getSyncStorage() });
    } finally {
      await refresh();
    }
  }, [refresh]);

  useEffect(() => {
    setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    refresh();

    const onOnline = () => {
      setIsOffline(false);
      flush();
    };
    const onOffline = () => {
      setIsOffline(true);
      refresh();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flush, refresh]);

  if (dismissed || (!isOffline && pending === 0 && conflicts === 0)) return null;

  return (
    <div
      role="status"
      className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 text-amber-900"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2">
          <CloudOff className="size-4 shrink-0" />
          <span>
            {isOffline
              ? 'Mode hors ligne : les mutations seront rejouerées dès la reconnexion.'
              : 'Des mutations sont en attente de synchronisation.'}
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
    </div>
  );
}

'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CloudOff, RefreshCw } from 'lucide-react';
import type { SyncOutboxEntry } from '@brain/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RESOURCE_PATHS } from '@/lib/operations';
import { describeChanges, SYNC_API_URL } from '@/lib/sync';
import { useSync } from './sync-provider';

function subscribeToNetwork(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** État enregistré sur le serveur de la ressource en conflit, `null` s'il est illisible. */
async function readServerResource(entry: SyncOutboxEntry): Promise<Record<string, unknown> | null> {
  try {
    const path = `${RESOURCE_PATHS[entry.resourceType]}/${entry.resourceId}`;
    const response = await fetch(`${SYNC_API_URL}${path}`, { cache: 'no-store' });
    return response.ok ? ((await response.json()) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function Changes({ entry }: { entry: SyncOutboxEntry }) {
  const [resource, setResource] = useState<Record<string, unknown> | null>(null);
  const isConflict = entry.status === 'conflict';

  useEffect(() => {
    if (!isConflict || !entry.resourceId) return;
    let ignore = false;
    void readServerResource(entry).then((loaded) => {
      if (!ignore) setResource(loaded);
    });
    return () => {
      ignore = true;
    };
  }, [entry, isConflict]);

  const changes = describeChanges(entry.body, resource);
  if (changes.length === 0) return null;
  return (
    <dl className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs">
      {changes.map((change) => (
        <div key={change.name}>
          <dt className="font-medium text-slate-700">{change.label}</dt>
          <dd className="line-clamp-4 break-words whitespace-pre-wrap text-slate-600">
            {isConflict ? 'Votre version : ' : null}
            {change.mine}
          </dd>
          {change.theirs !== null ? (
            <dd className="line-clamp-4 break-words whitespace-pre-wrap text-slate-600">
              Version enregistrée : {change.theirs}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function PendingEntry({ entry }: { entry: SyncOutboxEntry }) {
  const { keepMine, discard } = useSync();
  const [busy, setBusy] = useState(false);

  async function run(work: (entry: SyncOutboxEntry) => Promise<void>) {
    setBusy(true);
    try {
      await work(entry);
    } finally {
      setBusy(false);
    }
  }

  const discardLabel = {
    pending: 'Annuler',
    conflict: 'Garder la version enregistrée',
    rejected: 'Abandonner',
  }[entry.status];
  const discardWarning =
    entry.status === 'conflict'
      ? 'Abandonner votre modification et garder la version enregistrée ?'
      : 'Abandonner cette modification ? Elle ne sera pas envoyée.';

  return (
    <li className="space-y-2 py-3">
      <p className="break-words text-slate-800">{entry.label}</p>
      {entry.message ? <p className="text-xs text-red-700">{entry.message}</p> : null}
      <Changes entry={entry} />
      <div className="flex flex-wrap gap-2">
        {entry.status === 'pending' ? null : (
          <Button size="xs" disabled={busy} onClick={() => run(keepMine)}>
            {entry.status === 'conflict' ? 'Garder ma version' : 'Réessayer'}
          </Button>
        )}
        <Button
          size="xs"
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (window.confirm(discardWarning)) void run(discard);
          }}
        >
          {discardLabel}
        </Button>
      </div>
    </li>
  );
}

/**
 * État de la synchronisation, visible seulement s'il y a quelque chose à dire :
 * connexion perdue, modifications en attente, conflits ou refus à trancher.
 */
export function SyncPanel() {
  const { entries, issue, flush } = useSync();
  const isDisconnected = useSyncExternalStore(
    subscribeToNetwork,
    () => !navigator.onLine,
    () => false,
  );
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const isOffline = isDisconnected || issue === 'offline';
  const toDecide = entries.filter((entry) => entry.status !== 'pending').length;
  const pending = entries.length - toDecide;
  // Toute évolution de la situation fait réapparaître un bandeau fermé.
  const situation = [isOffline, issue === 'session', pending, toDecide].join();

  if ((!isOffline && entries.length === 0) || dismissed === situation) return null;

  let message = 'Envoi de vos modifications en cours…';
  if (toDecide > 0) message = 'Certaines modifications demandent votre décision.';
  else if (issue === 'session') message = 'Reconnectez-vous pour envoyer vos modifications.';
  else if (isOffline) {
    message =
      'Vous êtes hors ligne. Vos modifications sont gardées sur cet appareil et partiront au retour de la connexion.';
  } else if (issue === 'busy') {
    message = 'Le serveur ne répond pas. Un nouvel essai aura lieu automatiquement.';
  }

  return (
    <section
      aria-label="Synchronisation"
      className="fixed inset-x-4 bottom-4 z-50 rounded-xl border border-amber-200 bg-white text-sm shadow-lg sm:left-auto sm:w-md"
    >
      <div className="flex flex-wrap items-center gap-2 rounded-t-xl bg-amber-50 px-4 py-3 text-amber-900 last:rounded-b-xl">
        <CloudOff className="size-4 shrink-0" />
        <p role="status" className="min-w-0 flex-1 basis-48">
          {message}
        </p>
        {pending > 0 ? <Badge variant="secondary">{pending} en attente</Badge> : null}
        {toDecide > 0 ? <Badge variant="destructive">{toDecide} à trancher</Badge> : null}
        <div className="flex w-full justify-end gap-2">
          {issue === 'session' ? (
            <Button size="xs" render={<Link href="/login" />}>
              Se connecter
            </Button>
          ) : pending > 0 ? (
            <Button size="xs" variant="outline" onClick={() => void flush()}>
              <RefreshCw /> Réessayer
            </Button>
          ) : null}
          {entries.length > 0 ? (
            <Button
              size="xs"
              variant="outline"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Masquer' : 'Voir'}
            </Button>
          ) : null}
          <Button size="xs" variant="ghost" onClick={() => setDismissed(situation)}>
            Fermer
          </Button>
        </div>
      </div>
      {expanded && entries.length > 0 ? (
        <ul className="max-h-[50vh] divide-y divide-slate-200 overflow-y-auto px-4">
          {entries.map((entry) => (
            <PendingEntry key={entry.id} entry={entry} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

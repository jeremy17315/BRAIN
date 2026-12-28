'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { SyncOutboxEntry, SyncRequest } from '@brain/shared';
import {
  buildOutboxEntry,
  CREATION_PAGES,
  flushOutbox,
  getSyncStorage,
  keepMine as keepMineInStorage,
  keepPageOffline,
  type FlushResult,
  type SyncIssue,
} from '@/lib/sync';
import { SyncPanel } from './sync-panel';

const RETRY_INTERVAL_MS = 30_000;
const CREATION_PAGES_DELAY_MS = 3_000;
const CREATION_PAGES_FLAG = 'brain-creation-pages-cached';
const CHANNEL = 'brain-sync';

interface SyncContextValue {
  /** Modifications du compte pas encore appliquées par le serveur. */
  entries: SyncOutboxEntry[];
  /** `false` tant que la file n'a pas été lue une première fois. */
  ready: boolean;
  issue: SyncIssue | null;
  /** Renvoie `false` si l'appareil n'a pas pu garder la modification. */
  enqueue: (
    request: SyncRequest,
    context: { id: string; expectedVersion: number | null },
  ) => Promise<boolean>;
  flush: () => Promise<void>;
  keepMine: (entry: SyncOutboxEntry) => Promise<void>;
  discard: (entry: SyncOutboxEntry) => Promise<void>;
  /** Remet à jour la copie hors ligne de la page ouverte. */
  refreshOfflineCopy: () => void;
}

// Hors du fournisseur (page de démonstration), rien ne peut être mis en attente.
const SyncContext = createContext<SyncContextValue>({
  entries: [],
  ready: false,
  issue: null,
  enqueue: () => Promise.resolve(false),
  flush: () => Promise.resolve(),
  keepMine: () => Promise.resolve(),
  discard: () => Promise.resolve(),
  refreshOfflineCopy: () => {},
});

export function useSync(): SyncContextValue {
  return useContext(SyncContext);
}

let lastFlush: Promise<unknown> = Promise.resolve();

/** Un seul rejeu à la fois, tous onglets confondus, pour respecter l'ordre des modifications. */
function exclusively(work: () => Promise<FlushResult>): Promise<FlushResult> {
  // `locks` n'existe qu'en HTTPS ou sur localhost ; à défaut, l'API écarte les doublons.
  if (navigator.locks) return navigator.locks.request(CHANNEL, work);
  const next = lastFlush.then(work, work);
  lastFlush = next;
  return next;
}

export function SyncProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [entries, setEntries] = useState<SyncOutboxEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [issue, setIssue] = useState<SyncIssue | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const offlineCopy = useRef<AbortController | null>(null);

  const readEntries = useCallback(async () => {
    try {
      setEntries(await getSyncStorage().list(userId));
    } catch {
      // IndexedDB indisponible (navigation privée) : la file reste vide.
    } finally {
      setReady(true);
    }
  }, [userId]);

  const refreshOfflineCopy = useCallback(() => {
    offlineCopy.current?.abort();
    offlineCopy.current = new AbortController();
    void keepPageOffline(
      `${window.location.pathname}${window.location.search}`,
      offlineCopy.current.signal,
    );
  }, []);

  const flush = useCallback(async () => {
    try {
      const storage = getSyncStorage();
      const result = await exclusively(() => flushOutbox({ storage, userId }));
      setIssue(result.issue);
      if (result.replayed > 0) {
        channel.current?.postMessage('synced');
        router.refresh();
        refreshOfflineCopy();
      }
    } catch {
      // Stockage illisible : `readEntries` laisse la file vide.
    }
    await readEntries();
  }, [readEntries, refreshOfflineCopy, router, userId]);

  const changed = useCallback(async () => {
    channel.current?.postMessage('changed');
    await readEntries();
    void flush();
  }, [flush, readEntries]);

  const enqueue = useCallback<SyncContextValue['enqueue']>(
    async (request, context) => {
      try {
        await getSyncStorage().put(buildOutboxEntry(request, { ...context, userId }));
      } catch {
        return false;
      }
      // Demande au navigateur de ne pas effacer la file s'il manque de place.
      void navigator.storage?.persist?.().catch(() => false);
      await changed();
      return true;
    },
    [changed, userId],
  );

  const keepMine = useCallback(
    async (entry: SyncOutboxEntry) => {
      await keepMineInStorage(getSyncStorage(), entry);
      await changed();
    },
    [changed],
  );

  const discard = useCallback(
    async (entry: SyncOutboxEntry) => {
      await getSyncStorage().remove(entry.id);
      await changed();
      // Le formulaire ouvert affiche encore la modification abandonnée.
      const isOpen = entry.resourceId && window.location.pathname.includes(entry.resourceId);
      if (isOpen && navigator.onLine) window.location.reload();
    },
    [changed],
  );

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const opened = new BroadcastChannel(CHANNEL);
    opened.onmessage = (event: MessageEvent<'changed' | 'synced'>) => {
      void readEntries();
      if (event.data === 'synced') router.refresh();
    };
    channel.current = opened;
    return () => {
      opened.close();
      channel.current = null;
    };
  }, [readEntries, router]);

  useEffect(() => {
    const start = setTimeout(() => {
      void readEntries().then(flush);
    });
    const onOnline = () => void flush();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flush();
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(start);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [flush, readEntries]);

  const hasPending = entries.some((entry) => entry.status === 'pending');
  useEffect(() => {
    // Session expirée : inutile d'insister avant une reconnexion.
    if (!hasPending || issue === 'session') return;
    const timer = setInterval(() => void flush(), RETRY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [flush, hasPending, issue]);

  useEffect(() => {
    refreshOfflineCopy();
    return () => offlineCopy.current?.abort();
  }, [pathname, refreshOfflineCopy]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (!navigator.serviceWorker?.controller) return;
      // Une fois par session suffit, sauf si la page de connexion a vidé le cache entre-temps.
      const isCached = await caches.match(CREATION_PAGES[0]!);
      if (isCached && sessionStorage.getItem(CREATION_PAGES_FLAG)) return;
      for (const page of CREATION_PAGES) await keepPageOffline(page, controller.signal);
      if (!controller.signal.aborted) sessionStorage.setItem(CREATION_PAGES_FLAG, '1');
    }, CREATION_PAGES_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const value = useMemo(
    () => ({ entries, ready, issue, enqueue, flush, keepMine, discard, refreshOfflineCopy }),
    [entries, ready, issue, enqueue, flush, keepMine, discard, refreshOfflineCopy],
  );

  return (
    <SyncContext.Provider value={value}>
      {children}
      <SyncPanel />
    </SyncContext.Provider>
  );
}

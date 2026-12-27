import type { SyncConflict, SyncOutboxEntry } from '@brain/shared';

/**
 * Abstract storage for the offline outbox. The browser uses IndexedDB,
 * tests and Node environments plug in the memory implementation.
 */
export interface SyncStorage {
  listOutbox(): Promise<SyncOutboxEntry[]>;
  putOutbox(entry: SyncOutboxEntry): Promise<void>;
  removeOutbox(id: string): Promise<void>;
  pendingCount(): Promise<number>;
  listConflicts(): Promise<SyncConflict[]>;
  addConflict(conflict: SyncConflict): Promise<void>;
  clear(): Promise<void>;
}

/** In-memory storage (tests / server-side fallback). */
export class MemorySyncStorage implements SyncStorage {
  private outbox = new Map<string, SyncOutboxEntry>();
  private conflicts: SyncConflict[] = [];

  async listOutbox(): Promise<SyncOutboxEntry[]> {
    return [...this.outbox.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async putOutbox(entry: SyncOutboxEntry): Promise<void> {
    // Idempotent: same id is replaced, never duplicated.
    this.outbox.set(entry.id, entry);
  }

  async removeOutbox(id: string): Promise<void> {
    this.outbox.delete(id);
  }

  pendingCount(): Promise<number> {
    return Promise.resolve(this.outbox.size);
  }

  async listConflicts(): Promise<SyncConflict[]> {
    return [...this.conflicts];
  }

  async addConflict(conflict: SyncConflict): Promise<void> {
    this.conflicts.push(conflict);
  }

  async clear(): Promise<void> {
    this.outbox.clear();
    this.conflicts = [];
  }
}

/** Browser storage: IndexedDB (versioned DB, two object stores). */
export class IndexedDBSyncStorage implements SyncStorage {
  static readonly DB_NAME = 'brain-offline-sync';
  static readonly DB_VERSION = 1;
  static readonly OUTBOX = 'outbox';
  static readonly CONFLICTS = 'conflicts';

  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      throw new Error('IndexedDB n’est pas disponible dans ce contexte.');
    }
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(IndexedDBSyncStorage.DB_NAME, IndexedDBSyncStorage.DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IndexedDBSyncStorage.OUTBOX)) {
          db.createObjectStore(IndexedDBSyncStorage.OUTBOX, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IndexedDBSyncStorage.CONFLICTS)) {
          db.createObjectStore(IndexedDBSyncStorage.CONFLICTS, { keyPath: 'outboxEntryId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB indisponible.'));
    });
    return this.dbPromise;
  }

  private async request<T>(
    store: 'outbox' | 'conflicts',
    mode: IDBTransactionMode,
    make: (tx: IDBTransaction) => IDBRequest<T>,
  ): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([store], mode);
      const req = make(tx);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB a échoué.'));
    });
  }

  async listOutbox(): Promise<SyncOutboxEntry[]> {
    const items = await this.request<SyncOutboxEntry[]>('outbox', 'readonly', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.OUTBOX).getAll(),
    );
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async putOutbox(entry: SyncOutboxEntry): Promise<void> {
    await this.request('outbox', 'readwrite', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.OUTBOX).put(entry),
    );
  }

  async removeOutbox(id: string): Promise<void> {
    await this.request('outbox', 'readwrite', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.OUTBOX).delete(id),
    );
  }

  async pendingCount(): Promise<number> {
    return this.request<number>('outbox', 'readonly', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.OUTBOX).count(),
    );
  }

  async listConflicts(): Promise<SyncConflict[]> {
    return this.request<SyncConflict[]>('conflicts', 'readonly', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.CONFLICTS).getAll(),
    );
  }

  async addConflict(conflict: SyncConflict): Promise<void> {
    await this.request('conflicts', 'readwrite', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.CONFLICTS).put(conflict),
    );
  }

  async clear(): Promise<void> {
    await this.request('outbox', 'readwrite', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.OUTBOX).clear(),
    );
    await this.request('conflicts', 'readwrite', (tx) =>
      tx.objectStore(IndexedDBSyncStorage.CONFLICTS).clear(),
    );
  }
}

/** Choose the best available storage for the current context. */
export function createSyncStorage(): SyncStorage {
  if (typeof indexedDB !== 'undefined') {
    return new IndexedDBSyncStorage();
  }
  return new MemorySyncStorage();
}

let singletonStorage: SyncStorage | undefined;

/** Process-wide storage singleton (one IndexedDB connection). */
export function getSyncStorage(): SyncStorage {
  if (!singletonStorage) singletonStorage = createSyncStorage();
  return singletonStorage;
}

/** Test helper: reset the singleton (not used in production). */
export function _resetSyncStorageForTests(): void {
  singletonStorage = undefined;
}

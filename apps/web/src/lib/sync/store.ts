import type { SyncOutboxEntry } from '@brain/shared';

/**
 * Stockage de la file d'attente hors ligne : IndexedDB dans le navigateur,
 * mémoire dans les tests.
 */
export interface SyncStorage {
  /** Entrées du compte, de la plus ancienne à la plus récente. */
  list(userId: string): Promise<SyncOutboxEntry[]>;
  put(entry: SyncOutboxEntry): Promise<void>;
  /** Sans effet si l'entrée a été retirée entre-temps. */
  update(id: string, changes: Partial<SyncOutboxEntry>): Promise<void>;
  remove(id: string): Promise<void>;
}

function ownEntries(entries: SyncOutboxEntry[], userId: string): SyncOutboxEntry[] {
  return entries
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export class MemorySyncStorage implements SyncStorage {
  private entries = new Map<string, SyncOutboxEntry>();

  async list(userId: string): Promise<SyncOutboxEntry[]> {
    return ownEntries([...this.entries.values()], userId);
  }

  async put(entry: SyncOutboxEntry): Promise<void> {
    this.entries.set(entry.id, entry);
  }

  async update(id: string, changes: Partial<SyncOutboxEntry>): Promise<void> {
    const entry = this.entries.get(id);
    if (entry) this.entries.set(id, { ...entry, ...changes });
  }

  async remove(id: string): Promise<void> {
    this.entries.delete(id);
  }
}

const DB_NAME = 'brain-offline-sync';
const DB_VERSION = 2;
const OUTBOX = 'outbox';

export class IndexedDBSyncStorage implements SyncStorage {
  private connection: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        // La version 1 n'a jamais reçu d'entrée : rien à reprendre.
        for (const name of [...db.objectStoreNames]) db.deleteObjectStore(name);
        db.createObjectStore(OUTBOX, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        // Laisse une version plus récente de l'application, ouverte ailleurs, migrer la base.
        db.onversionchange = () => {
          db.close();
          this.connection = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB indisponible.'));
    }).catch((error: unknown) => {
      this.connection = null;
      throw error;
    });
    return this.connection;
  }

  /** Se termine quand la transaction est validée : l'entrée est alors réellement sur le disque. */
  private async run<T>(
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(OUTBOX, mode);
      const request = work(transaction.objectStore(OUTBOX));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('Écriture IndexedDB annulée.'));
    });
  }

  async list(userId: string): Promise<SyncOutboxEntry[]> {
    const entries = await this.run<SyncOutboxEntry[]>('readonly', (store) => store.getAll());
    return ownEntries(entries, userId);
  }

  async put(entry: SyncOutboxEntry): Promise<void> {
    await this.run('readwrite', (store) => store.put(entry));
  }

  async update(id: string, changes: Partial<SyncOutboxEntry>): Promise<void> {
    await this.run<SyncOutboxEntry | undefined>('readwrite', (store) => {
      const request = store.get(id) as IDBRequest<SyncOutboxEntry | undefined>;
      request.onsuccess = () => {
        if (request.result) store.put({ ...request.result, ...changes });
      };
      return request;
    });
  }

  async remove(id: string): Promise<void> {
    await this.run('readwrite', (store) => store.delete(id));
  }
}

let sharedStorage: SyncStorage | undefined;

/** Stockage du navigateur. Ses méthodes échouent si IndexedDB est indisponible. */
export function getSyncStorage(): SyncStorage {
  sharedStorage ??= new IndexedDBSyncStorage();
  return sharedStorage;
}

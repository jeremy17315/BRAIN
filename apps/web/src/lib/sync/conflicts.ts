import type { SyncOutboxEntry } from '@brain/shared';
import type { SyncStorage } from './store';

export function sameResource(
  entry: Pick<SyncOutboxEntry, 'resourceType' | 'resourceId'>,
  other: Pick<SyncOutboxEntry, 'resourceType' | 'resourceId'>,
): boolean {
  return (
    entry.resourceId !== null &&
    entry.resourceId === other.resourceId &&
    entry.resourceType === other.resourceType
  );
}

/**
 * Fait passer à `version` les autres modifications de la même ressource faites
 * à partir de la même version. Sans cela, la deuxième modification hors ligne
 * d'un élément entrerait en conflit avec la première.
 */
export async function rebaseFollowers(
  storage: SyncStorage,
  entry: SyncOutboxEntry,
  version: number,
): Promise<void> {
  for (const follower of await storage.list(entry.userId)) {
    if (
      follower.id !== entry.id &&
      follower.expectedVersion !== null &&
      follower.expectedVersion === entry.expectedVersion &&
      sameResource(follower, entry)
    ) {
      await storage.update(follower.id, { expectedVersion: version });
    }
  }
}

/** L'utilisateur garde sa modification : elle s'appliquera à la version actuelle du serveur. */
export async function keepMine(storage: SyncStorage, entry: SyncOutboxEntry): Promise<void> {
  if (entry.serverVersion !== null) {
    await rebaseFollowers(storage, entry, entry.serverVersion);
  }
  await storage.update(entry.id, {
    expectedVersion: entry.serverVersion ?? entry.expectedVersion,
    serverVersion: null,
    status: 'pending',
    message: null,
  });
}

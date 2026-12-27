import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearDocumentCaches } from './offline-cache';

describe('clearDocumentCaches', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('supprime les pages privées de toutes les versions et garde les fichiers statiques', async () => {
    const remove = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('caches', {
      keys: vi
        .fn()
        .mockResolvedValue(['brain-static-v2', 'brain-documents-v1', 'brain-documents-v2']),
      delete: remove,
    });

    await clearDocumentCaches();

    expect(remove.mock.calls).toEqual([['brain-documents-v1'], ['brain-documents-v2']]);
  });

  it('ne fait rien si le navigateur ne propose pas de cache', async () => {
    vi.stubGlobal('caches', undefined);

    await expect(clearDocumentCaches()).resolves.toBeUndefined();
  });
});

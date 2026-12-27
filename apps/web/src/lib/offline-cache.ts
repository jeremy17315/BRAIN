/** Préfixe des caches de pages créés par `public/sw.js`. */
const DOCUMENT_CACHE_PREFIX = 'brain-documents-';

/**
 * Supprime les pages privées gardées par le service worker pour le mode hors
 * ligne. Sans cela, elles restent lisibles après la déconnexion.
 */
export async function clearDocumentCaches(): Promise<void> {
  // `caches` n'existe que dans un contexte sécurisé (HTTPS ou localhost).
  if (typeof caches === 'undefined') return;
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(DOCUMENT_CACHE_PREFIX))
      .map((name) => caches.delete(name)),
  );
}

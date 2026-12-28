/** Pages de création : disponibles hors ligne même si l'utilisateur ne les a jamais ouvertes. */
export const CREATION_PAGES = ['/ideas/new', '/tasks/new', '/projects/new', '/notes/new'];

/** Fichiers JavaScript et CSS nécessaires à une page, d'après son HTML. */
export function pageAssets(html: string): string[] {
  return [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>?)]+\.(?:js|css)/g) ?? [])];
}

/**
 * Fait mettre une page en cache par le service worker (`public/sw.js`), qui ne
 * voit sinon que les pages chargées en entier, pas la navigation par les liens.
 */
export async function keepPageOffline(path: string, signal: AbortSignal): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return;
  if (!navigator.onLine) return;
  try {
    // `manual` : une session expirée redirige vers la connexion, à ne pas garder à la place.
    const response = await fetch(path, {
      headers: { Accept: 'text/html' },
      redirect: 'manual',
      signal,
    });
    if (!response.ok) return;
    const assets = pageAssets(await response.text());
    await Promise.all(assets.map((asset) => fetch(asset, { signal })));
  } catch {
    // Confort seulement : la page restera indisponible hors ligne.
  }
}

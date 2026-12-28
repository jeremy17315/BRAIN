/* BRAIN service worker — cache offline + network-first for documents.
 *
 * Strategy:
 * - static assets (/_next/static, icons, fonts): cache-first (stale-while-revalidate)
 * - navigations/HTML: network-first, cached fallback, offline.html as last resort
 * - /api/*: always network (no cache ever)
 *
 * The version below is bumped whenever the precached assets change; the old
 * cache entries are deleted on activate so stale payloads never survive.
 *
 * Cached documents hold private data: the login page deletes every
 * `brain-documents-*` cache (src/lib/offline-cache.ts). Keep that prefix.
 */

const VERSION = 'v3';
const STATIC_CACHE = `brain-static-${VERSION}`;
const DOCUMENT_CACHE = `brain-documents-${VERSION}`;

const PRECACHE = ['/', '/offline.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== DOCUMENT_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname === '/icon.svg' ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.webmanifest')
  );
}

function isDocumentNavigation(request) {
  const accept = request.headers.get('accept') ?? '';
  return request.mode === 'navigate' || accept.includes('text/html');
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(DOCUMENT_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await caches.match('/offline.html');
    if (offline) return offline;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;
  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/')) return; // always network

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (isDocumentNavigation(request)) {
    event.respondWith(networkFirst(request));
    return;
  }
});

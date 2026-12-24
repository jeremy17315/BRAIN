'use client';

import { useEffect } from 'react';

/**
 * Service worker lifecycle.
 *
 * - Production: registers the worker (offline/cache strategy).
 * - Development: unregisters any stale worker (it would cache pages and
 *   fight Next's hot reload, producing stale, broken pages) and clears the
 *   brain caches. Cached documents are not used in dev.
 */
export function SwRegistration() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silent: offline support is progressive, never fatal.
      });
      return;
    }
    navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        for (const registration of registrations) {
          await registration.unregister();
        }
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((key) => key.startsWith('brain-'))
              .map((key) => caches.delete(key)),
          );
        }
      })
      .catch(() => {});
  }, []);
  return null;
}

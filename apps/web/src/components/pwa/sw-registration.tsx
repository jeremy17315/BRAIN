'use client';

import { useEffect } from 'react';

/**
 * Registers the service worker (offline/cache strategy) once, client-side.
 * The worker itself stays a static file (public/sw.js) so it works in every
 * deployment without build tooling.
 */
export function SwRegistration() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Silent: offline support is progressive, never fatal.
    });
  }, []);
  return null;
}

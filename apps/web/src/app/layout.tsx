import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SwRegistration } from '@/components/pwa/sw-registration';
import { OfflineBanner } from '@/components/pwa/offline-banner';
import './globals.css';

/**
 * Note: `next/font/google` (Geist) cannot be downloaded in offline
 * environments, which fails the production build. The app uses native
 * system font stacks through the same CSS variables (--font-sans /
 * --font-geist-mono) so the design stays intact.
 */
const systemFontsStyle = `
  :root {
    --font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    --font-geist-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace;
  }
`;

export const metadata: Metadata = {
  title: 'BRAIN — Your Personal Project Manager',
  description: 'Centralisez vos idées, projets, tâches et objectifs avec BRAIN.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
  appleWebApp: {
    capable: true,
    title: 'BRAIN',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#111c3d',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <style dangerouslySetInnerHTML={{ __html: systemFontsStyle }} />
        <SwRegistration />
        <OfflineBanner />
        {children}
      </body>
    </html>
  );
}

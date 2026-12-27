import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { AuthenticatedShell } from '@/components/auth/authenticated-shell';

function ProtectedLoading() {
  return (
    <div
      className="min-h-screen bg-slate-50 lg:pl-64"
      role="status"
      aria-label="Vérification de la session"
    >
      <div className="h-16 border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:h-auto lg:w-64 lg:border-r lg:border-b-0" />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ProtectedLoading />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

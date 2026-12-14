import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { AuthenticatedShell } from '@/components/auth/authenticated-shell';

function ProtectedLoading() {
  return (
    <div
      className="min-h-screen bg-slate-50 p-8"
      role="status"
      aria-label="Vérification de la session"
    >
      <div className="mx-auto h-16 max-w-6xl animate-pulse rounded-xl bg-white" />
      <div className="mx-auto mt-10 h-72 max-w-6xl animate-pulse rounded-2xl bg-white" />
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

import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/auth/sidebar';
import { SyncProvider } from '@/components/sync/sync-provider';
import { getCurrentUser } from '@/lib/auth';

export async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <SyncProvider key={user.id} userId={user.id}>
      <div className="min-h-screen bg-slate-50 text-slate-950 lg:pl-64">
        <Sidebar user={{ firstName: user.firstName, email: user.email }} />
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </SyncProvider>
  );
}

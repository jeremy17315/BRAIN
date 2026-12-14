import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Activity,
  Archive,
  Bell,
  BrainCircuit,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Library,
  Lightbulb,
  LogOut,
  NotebookPen,
  Search,
  Shapes,
  Target,
  UserRound,
} from 'lucide-react';
import { logoutAction } from '@/app/(protected)/actions';
import { AvatarFallback } from '@/components/auth/avatar-fallback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getCurrentUser } from '@/lib/auth';

export async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex min-h-18 max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="rounded-xl bg-[#111c3d] p-2 text-white">
              <BrainCircuit className="size-5" />
            </span>
            <span className="font-bold tracking-[0.2em] text-[#111c3d]">BRAIN</span>
          </Link>
          <form
            action="/search"
            method="get"
            className="hidden min-w-40 flex-1 lg:block lg:max-w-xs"
          >
            <Input
              name="q"
              placeholder="Rechercher…"
              aria-label="Recherche globale"
              className="h-9 bg-slate-50"
            />
          </form>
          <nav
            className="flex max-w-full items-center gap-1 overflow-x-auto"
            aria-label="Navigation principale"
          >
            <Button variant="ghost" render={<Link href="/dashboard" />}>
              <LayoutDashboard />
              <span className="hidden sm:inline">Tableau de bord</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/search" />}>
              <Search />
              <span className="hidden lg:inline">Recherche</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/activities" />}>
              <Activity />
              <span className="hidden lg:inline">Activité</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/ideas" />}>
              <Lightbulb />
              <span className="hidden lg:inline">Idées</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/projects" />}>
              <FolderKanban />
              <span className="hidden lg:inline">Projets</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/tasks" />}>
              <CheckSquare />
              <span className="hidden lg:inline">Tâches</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/calendar" />}>
              <CalendarDays />
              <span className="hidden lg:inline">Calendrier</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/notes" />}>
              <NotebookPen />
              <span className="hidden lg:inline">Notes</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/resources" />}>
              <Library />
              <span className="hidden lg:inline">Ressources</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/goals" />}>
              <Target />
              <span className="hidden lg:inline">Objectifs</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/archives" />}>
              <Archive />
              <span className="hidden lg:inline">Archives</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/reminders" />}>
              <Bell />
              <span className="hidden lg:inline">Rappels</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/categories" />}>
              <Shapes />
              <span className="hidden lg:inline">Catégories</span>
            </Button>
            <Button variant="ghost" size="sm" render={<Link href="/profile" />}>
              <UserRound />
              <span className="hidden lg:inline">Profil</span>
            </Button>
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="text-sm font-medium">{user.firstName}</p>
              <p className="max-w-40 truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <AvatarFallback name={user.firstName} />
            <form action={logoutAction}>
              <Button variant="ghost" size="icon" type="submit" aria-label="Se déconnecter">
                <LogOut />
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}

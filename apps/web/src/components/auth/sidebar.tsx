'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Menu,
  NotebookPen,
  Search,
  Shapes,
  Target,
  X,
} from 'lucide-react';
import { logoutAction } from '@/app/(protected)/actions';
import { AvatarFallback } from '@/components/auth/avatar-fallback';
import { useSync } from '@/components/sync/sync-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface SidebarUser {
  firstName: string;
  email: string;
}

const navigationGroups = [
  [
    { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { href: '/search', label: 'Recherche', icon: Search },
  ],
  [
    { href: '/ideas', label: 'Idées', icon: Lightbulb },
    { href: '/projects', label: 'Projets', icon: FolderKanban },
    { href: '/tasks', label: 'Tâches', icon: CheckSquare },
    { href: '/goals', label: 'Objectifs', icon: Target },
    { href: '/calendar', label: 'Calendrier', icon: CalendarDays },
    { href: '/reminders', label: 'Rappels', icon: Bell },
  ],
  [
    { href: '/notes', label: 'Notes', icon: NotebookPen },
    { href: '/resources', label: 'Ressources', icon: Library },
    { href: '/categories', label: 'Catégories', icon: Shapes },
  ],
  [
    { href: '/activities', label: 'Activité', icon: Activity },
    { href: '/archives', label: 'Archives', icon: Archive },
  ],
];

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
      <span className="rounded-xl bg-[#111c3d] p-2 text-white">
        <BrainCircuit className="size-5" />
      </span>
      <span className="font-bold tracking-[0.2em] text-[#111c3d]">BRAIN</span>
    </Link>
  );
}

function SidebarContent({ user, onNavigate }: { user: SidebarUser; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { entries } = useSync();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <form action="/search" method="get" className="px-3 pb-3">
        <Input
          name="q"
          placeholder="Rechercher…"
          aria-label="Recherche globale"
          className="h-9 bg-slate-50"
        />
      </form>
      <nav
        className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-color:var(--color-slate-300)_transparent] [scrollbar-width:thin]"
        aria-label="Navigation principale"
      >
        {navigationGroups.map((group) => (
          <ul
            key={group[0]?.href}
            className="space-y-0.5 border-slate-200 not-first:mt-2 not-first:border-t not-first:pt-2"
          >
            {group.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'flex h-10 items-center lg:h-8 gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 outline-none hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-3 focus-visible:ring-ring/50',
                    isActive(href) && 'bg-[#111c3d] text-white hover:bg-[#1d2c55] hover:text-white',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </nav>
      <div className="flex items-center gap-1 border-t border-slate-200 p-3">
        <Link
          href="/profile"
          onClick={onNavigate}
          aria-label={`Profil de ${user.firstName}`}
          aria-current={isActive('/profile') ? 'page' : undefined}
          className={cn(
            'flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 outline-none hover:bg-slate-100 focus-visible:ring-3 focus-visible:ring-ring/50',
            isActive('/profile') && 'bg-slate-100',
          )}
        >
          <AvatarFallback name={user.firstName} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{user.firstName}</span>
            <span className="block truncate text-xs text-slate-500">{user.email}</span>
          </span>
        </Link>
        <form
          action={logoutAction}
          onSubmit={(event) => {
            if (
              entries.length > 0 &&
              !window.confirm(
                'Des modifications ne sont pas encore envoyées. Elles resteront sur cet appareil jusqu’à votre prochaine connexion. Se déconnecter ?',
              )
            ) {
              event.preventDefault();
            }
          }}
        >
          <Button variant="ghost" size="icon" type="submit" aria-label="Se déconnecter">
            <LogOut />
          </Button>
        </form>
      </div>
    </>
  );
}

export function Sidebar({ user }: { user: SidebarUser }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const closeDrawer = () => drawer.current?.close();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-5 py-4">
          <Brand />
        </div>
        <SidebarContent user={user} />
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-3 backdrop-blur lg:hidden">
        <Brand />
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Ouvrir le menu"
          aria-haspopup="dialog"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu />
        </Button>
      </header>
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(event) => {
          // Seul un clic sur l'arrière-plan cible la boîte de dialogue elle-même.
          if (event.target === event.currentTarget) closeDrawer();
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] flex-col bg-white text-slate-950 backdrop:bg-slate-950/40 open:flex"
      >
        <div className="flex items-center justify-between px-5 py-4">
          <Brand onNavigate={closeDrawer} />
          <Button variant="ghost" size="icon-lg" aria-label="Fermer le menu" onClick={closeDrawer}>
            <X />
          </Button>
        </div>
        <SidebarContent user={user} onNavigate={closeDrawer} />
      </dialog>
    </>
  );
}

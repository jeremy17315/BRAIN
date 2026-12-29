import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BrainCircuit, Check, Container, FileCode2, Layers3 } from 'lucide-react';
import { ServiceStatus } from '@/components/foundation/service-status';
import { ServiceStatusLoading } from '@/components/foundation/service-status-loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const foundations = [
  {
    icon: Layers3,
    title: 'Monorepo partagé',
    description: 'Next.js, NestJS et contrats TypeScript réunis dans un workspace pnpm.',
  },
  {
    icon: FileCode2,
    title: 'Modèle versionné',
    description: 'Schéma Prisma complet, relations explicites et migration SQL initiale.',
  },
  {
    icon: Container,
    title: 'Docker dès le départ',
    description: 'Développement avec hot reload, production isolée et volumes persistants.',
  },
];

export default function Home() {
  const documentationUrl = process.env.NEXT_PUBLIC_API_DOCS_URL;

  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-950">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-violet-200/50 via-blue-100/40 to-transparent" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-14 px-6 py-10 sm:px-10 lg:py-14">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#111c3d] p-2.5 text-white shadow-lg shadow-blue-950/15">
              <BrainCircuit className="size-6" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-[0.22em]">BRAIN</p>
              <p className="text-[10px] font-medium tracking-[0.16em] text-slate-500">
                YOUR PERSONAL PROJECT MANAGER
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="hidden bg-white/70 lg:inline-flex">
              Phase 05 · Dashboard et recherche
            </Badge>
            <Button variant="outline" render={<Link href="/login" />}>
              Se connecter
            </Button>
          </div>
        </header>

        <section className="grid items-end gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-5">
            <Badge className="bg-violet-100 text-violet-800 hover:bg-violet-100">
              Socle technique · v0.1.0
            </Badge>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-[#111c3d] sm:text-5xl">
              Une base saine pour capturer, construire et accomplir.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Cette page vérifie la communication réelle entre le frontend, l’API et PostgreSQL. Le
              Brain Dump et la gestion de projets sont connectés à l’API.
            </p>
          </div>
          {documentationUrl ? (
            <div className="flex lg:justify-end">
              <Button
                size="lg"
                className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
                render={<a href={documentationUrl} target="_blank" rel="noreferrer" />}
              >
                Documentation Swagger
                <ArrowUpRight />
              </Button>
            </div>
          ) : null}
        </section>

        <Suspense fallback={<ServiceStatusLoading />}>
          <ServiceStatus />
        </Suspense>

        <section className="grid gap-6 rounded-2xl bg-[#111c3d] p-7 text-white shadow-xl shadow-blue-950/10 sm:p-9 lg:grid-cols-3">
          {foundations.map(({ icon: Icon, title, description }) => (
            <article key={title} className="space-y-3">
              <Icon className="size-5 text-violet-300" />
              <h2 className="font-medium">{title}</h2>
              <p className="text-sm leading-6 text-slate-300">{description}</p>
            </article>
          ))}
        </section>

        <footer className="flex flex-col gap-3 border-t border-slate-200 pt-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Capture your ideas. Build your projects. Achieve your goals.</span>
          <span className="inline-flex items-center gap-2">
            <Check className="size-4 text-emerald-600" /> Dashboard et recherche connectés
          </span>
        </footer>
      </div>
    </main>
  );
}

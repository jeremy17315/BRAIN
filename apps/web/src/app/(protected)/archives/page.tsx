import Link from 'next/link';
import { Archive } from 'lucide-react';
import { ArchiveSection } from '@/components/productivity/archive-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getArchives } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function ArchivesPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const archives = await getArchives({ q: values.q, type: values.type });
  const total =
    archives.ideas.length +
    archives.projects.length +
    archives.notes.length +
    archives.resources.length +
    archives.goals.length;
  return (
    <div className="space-y-7">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Archives</h1>
        <p className="mt-2 text-slate-600">
          Restaurez vos contenus ou supprimez-les définitivement après confirmation.
        </p>
      </section>
      <form
        method="get"
        action="/archives"
        className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
      >
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="q">Recherche</Label>
          <Input id="q" name="q" defaultValue={values.q} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            defaultValue={values.type ?? ''}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
          >
            <option value="">Tous</option>
            <option value="IDEA">Idées</option>
            <option value="PROJECT">Projets</option>
            <option value="NOTE">Notes</option>
            <option value="RESOURCE">Ressources</option>
            <option value="GOAL">Objectifs</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button type="submit">Filtrer</Button>
          <Button type="button" variant="outline" render={<Link href="/archives" />}>
            Réinitialiser
          </Button>
        </div>
      </form>
      {total > 0 ? (
        <div className="space-y-5">
          <ArchiveSection
            type="IDEA"
            title="Idées"
            items={archives.ideas.map((idea) => ({
              id: idea.id,
              title: idea.title,
              subtitle: idea.status,
            }))}
          />
          <ArchiveSection
            type="PROJECT"
            title="Projets"
            items={archives.projects.map((project) => ({
              id: project.id,
              title: project.name,
              subtitle: project.status,
            }))}
          />
          <ArchiveSection
            type="NOTE"
            title="Notes"
            items={archives.notes.map((note) => ({
              id: note.id,
              title: note.title,
              subtitle: note.project?.name,
            }))}
          />
          <ArchiveSection
            type="RESOURCE"
            title="Ressources"
            items={archives.resources.map((resource) => ({
              id: resource.id,
              title: resource.title,
              subtitle: resource.type,
            }))}
          />
          <ArchiveSection
            type="GOAL"
            title="Objectifs"
            items={archives.goals.map((goal) => ({
              id: goal.id,
              title: goal.title,
              subtitle: goal.status,
            }))}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <Archive className="mx-auto mb-4 size-8 text-violet-500" />
          <h2 className="font-medium text-[#111c3d]">Aucune archive</h2>
          <p className="mt-2 text-sm text-slate-500">
            Les éléments archivés apparaîtront ici avec leurs relations conservées.
          </p>
        </div>
      )}
    </div>
  );
}

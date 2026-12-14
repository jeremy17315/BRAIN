import Link from 'next/link';
import { NotebookPen, Plus } from 'lucide-react';
import { EmptyState } from '@/components/content/empty-state';
import { PaginationControls } from '@/components/content/pagination-controls';
import { NoteCard } from '@/components/productivity/note-card';
import { ProductivityFilters } from '@/components/productivity/productivity-filters';
import { Button } from '@/components/ui/button';
import { getCategories, getNotes, getProjects } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function NotesPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const [notes, categories, projects] = await Promise.all([
    getNotes({
      q: values.q,
      categoryId: values.categoryId,
      projectId: values.projectId,
      tag: values.tag,
      archived: values.archived,
      sort: values.sort,
      page: values.page,
      pageSize: 12,
    }),
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Notes</h1>
          <p className="mt-2 text-slate-600">
            Centralisez vos informations et liez-les à vos projets.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/notes/new" />}
        >
          <Plus /> Nouvelle note
        </Button>
      </section>
      <ProductivityFilters
        kind="notes"
        categories={categories}
        projects={projects.items}
        values={values}
      />
      {notes.items.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {notes.items.map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title="Aucune note trouvée"
          description="Créez une note indépendante ou associée à un projet."
          actionLabel="Nouvelle note"
          actionHref="/notes/new"
        />
      )}
      <PaginationControls
        basePath="/notes"
        page={notes.page}
        totalPages={notes.totalPages}
        total={notes.total}
        query={values}
      />
    </div>
  );
}

import Link from 'next/link';
import { FolderKanban, LayoutGrid, List, Plus, SquareKanban } from 'lucide-react';
import type { ProjectView } from '@brain/shared';
import { ContentFilters } from '@/components/content/content-filters';
import { EmptyState } from '@/components/content/empty-state';
import { PaginationControls } from '@/components/content/pagination-controls';
import { ProjectsView } from '@/components/content/projects-view';
import { Button } from '@/components/ui/button';
import { getCategories, getProjects } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function ProjectsPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const view: ProjectView =
    values.view === 'list' || values.view === 'kanban' ? values.view : 'cards';
  const [projects, categories] = await Promise.all([
    getProjects({
      q: values.q,
      categoryId: values.categoryId,
      status: values.status,
      priority: values.priority,
      tag: values.tag,
      sort: values.sort,
      page: values.page,
      pageSize: view === 'kanban' ? 100 : 12,
    }),
    getCategories(),
  ]);

  function viewHref(target: ProjectView): string {
    const params = new URLSearchParams();
    if (values.status) params.set('status', values.status);
    return `/projects?${params.toString()}${params.size ? '&' : ''}view=${target}`;
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Projets</h1>
          <p className="mt-2 text-slate-600">
            Organisez vos réalisations et suivez une progression calculée depuis les tâches.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/projects/new" />}
        >
          <Plus /> Nouveau projet
        </Button>
      </section>
      <div className="flex flex-wrap gap-2" aria-label="Type de vue">
        <Button
          variant={view === 'cards' ? 'default' : 'outline'}
          size="sm"
          render={<Link href={viewHref('cards')} />}
        >
          <LayoutGrid /> Cartes
        </Button>
        <Button
          variant={view === 'list' ? 'default' : 'outline'}
          size="sm"
          render={<Link href={viewHref('list')} />}
        >
          <List /> Liste
        </Button>
        <Button
          variant={view === 'kanban' ? 'default' : 'outline'}
          size="sm"
          render={<Link href={viewHref('kanban')} />}
        >
          <SquareKanban /> Kanban
        </Button>
      </div>
      <ContentFilters type="projects" categories={categories} values={values} view={view} />
      {projects.items.length > 0 ? (
        <ProjectsView projects={projects.items} view={view} />
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="Aucun projet trouvé"
          description="Créez un projet directement ou transformez une idée depuis le Brain Dump."
          actionLabel="Créer un projet"
          actionHref="/projects/new"
        />
      )}
      <PaginationControls
        basePath="/projects"
        page={projects.page}
        totalPages={projects.totalPages}
        total={projects.total}
        query={{ ...values, view }}
      />
    </div>
  );
}

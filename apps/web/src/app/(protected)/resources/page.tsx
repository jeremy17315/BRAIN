import Link from 'next/link';
import { Library, Plus } from 'lucide-react';
import { EmptyState } from '@/components/content/empty-state';
import { PaginationControls } from '@/components/content/pagination-controls';
import { ProductivityFilters } from '@/components/productivity/productivity-filters';
import { ResourceCard } from '@/components/productivity/resource-card';
import { Button } from '@/components/ui/button';
import { getCategories, getProjects, getResources } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function ResourcesPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const [resources, categories, projects] = await Promise.all([
    getResources({
      q: values.q,
      type: values.type,
      categoryId: values.categoryId,
      projectId: values.projectId,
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
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Ressources</h1>
          <p className="mt-2 text-slate-600">
            Liens, documentation, dépôts et fichiers centralisés.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/resources/new" />}
        >
          <Plus /> Nouvelle ressource
        </Button>
      </section>
      <ProductivityFilters
        kind="resources"
        categories={categories}
        projects={projects.items}
        values={values}
      />
      {resources.items.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {resources.items.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Library}
          title="Aucune ressource trouvée"
          description="Enregistrez un lien, une documentation ou un fichier."
          actionLabel="Nouvelle ressource"
          actionHref="/resources/new"
        />
      )}
      <PaginationControls
        basePath="/resources"
        page={resources.page}
        totalPages={resources.totalPages}
        total={resources.total}
        query={values}
      />
    </div>
  );
}

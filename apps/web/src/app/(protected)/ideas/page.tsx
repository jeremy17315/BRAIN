import Link from 'next/link';
import { Lightbulb, Plus } from 'lucide-react';
import { ContentFilters } from '@/components/content/content-filters';
import { EmptyState } from '@/components/content/empty-state';
import { IdeaCard } from '@/components/content/idea-card';
import { PaginationControls } from '@/components/content/pagination-controls';
import { QuickIdeaForm } from '@/components/content/quick-idea-form';
import { Button } from '@/components/ui/button';
import { getCategories, getIdeas } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function IdeasPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const [ideas, categories] = await Promise.all([
    getIdeas({
      q: values.q,
      categoryId: values.categoryId,
      status: values.status,
      priority: values.priority,
      tag: values.tag,
      sort: values.sort,
      page: values.page,
      pageSize: 12,
    }),
    getCategories(),
  ]);

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Brain Dump</h1>
          <p className="mt-2 text-slate-600">
            Capturez d’abord, structurez ensuite. Aucune idée ne doit devenir un projet.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/ideas/new" />}
        >
          <Plus /> Nouvelle idée détaillée
        </Button>
      </section>
      <QuickIdeaForm />
      <ContentFilters type="ideas" categories={categories} values={values} />
      {ideas.items.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {ideas.items.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Lightbulb}
          title="Aucune idée trouvée"
          description="Modifiez les filtres ou capturez votre première idée sans créer de projet."
          actionLabel="Nouvelle idée"
          actionHref="/ideas/new"
        />
      )}
      <PaginationControls
        basePath="/ideas"
        page={ideas.page}
        totalPages={ideas.totalPages}
        total={ideas.total}
        query={values}
      />
    </div>
  );
}

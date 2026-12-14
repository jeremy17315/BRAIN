import Link from 'next/link';
import { Plus, Target } from 'lucide-react';
import { EmptyState } from '@/components/content/empty-state';
import { PaginationControls } from '@/components/content/pagination-controls';
import { GoalCard } from '@/components/productivity/goal-card';
import { ProductivityFilters } from '@/components/productivity/productivity-filters';
import { Button } from '@/components/ui/button';
import { getCategories, getGoals, getProjects } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function GoalsPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const [goals, categories, projects] = await Promise.all([
    getGoals({
      q: values.q,
      categoryId: values.categoryId,
      status: values.status,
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
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Objectifs</h1>
          <p className="mt-2 text-slate-600">
            Définissez les résultats à atteindre et associez les projets qui y contribuent.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/goals/new" />}
        >
          <Plus /> Nouvel objectif
        </Button>
      </section>
      <ProductivityFilters
        kind="goals"
        categories={categories}
        projects={projects.items}
        values={values}
      />
      {goals.items.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals.items.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Target}
          title="Aucun objectif trouvé"
          description="Définissez un résultat personnel ou professionnel à atteindre."
          actionLabel="Nouvel objectif"
          actionHref="/goals/new"
        />
      )}
      <PaginationControls
        basePath="/goals"
        page={goals.page}
        totalPages={goals.totalPages}
        total={goals.total}
        query={values}
      />
    </div>
  );
}

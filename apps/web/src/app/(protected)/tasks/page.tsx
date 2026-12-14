import Link from 'next/link';
import { CheckSquare, LayoutList, Plus, SquareKanban } from 'lucide-react';
import type { TaskView } from '@brain/shared';
import { EmptyState } from '@/components/content/empty-state';
import { PaginationControls } from '@/components/content/pagination-controls';
import { TaskFilters } from '@/components/productivity/task-filters';
import { TasksView } from '@/components/productivity/tasks-view';
import { Button } from '@/components/ui/button';
import { getProjects, getTasks } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function TasksPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const view: TaskView = values.view === 'kanban' ? 'kanban' : 'list';
  const [tasks, projects] = await Promise.all([
    getTasks({
      q: values.q,
      projectId: values.projectId,
      status: values.status,
      priority: values.priority,
      due: values.due,
      sort: values.sort,
      page: values.page,
      pageSize: view === 'kanban' ? 100 : 20,
    }),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Tâches</h1>
          <p className="mt-2 text-slate-600">
            Planifiez des tâches indépendantes ou liées à vos projets.
          </p>
        </div>
        <Button
          className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
          render={<Link href="/tasks/new" />}
        >
          <Plus /> Nouvelle tâche
        </Button>
      </section>
      <div className="flex gap-2">
        <Button
          variant={view === 'list' ? 'default' : 'outline'}
          size="sm"
          render={<Link href="/tasks?view=list" />}
        >
          <LayoutList /> Liste
        </Button>
        <Button
          variant={view === 'kanban' ? 'default' : 'outline'}
          size="sm"
          render={<Link href="/tasks?view=kanban" />}
        >
          <SquareKanban /> Kanban
        </Button>
      </div>
      <TaskFilters projects={projects.items} values={values} view={view} />
      {tasks.items.length > 0 ? (
        <TasksView tasks={tasks.items} view={view} />
      ) : (
        <EmptyState
          icon={CheckSquare}
          title="Aucune tâche trouvée"
          description="Modifiez les filtres ou créez une tâche indépendante ou liée à un projet."
          actionLabel="Nouvelle tâche"
          actionHref="/tasks/new"
        />
      )}
      <PaginationControls
        basePath="/tasks"
        page={tasks.page}
        totalPages={tasks.totalPages}
        total={tasks.total}
        query={{ ...values, view }}
      />
    </div>
  );
}

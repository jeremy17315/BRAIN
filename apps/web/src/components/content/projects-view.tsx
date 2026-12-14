import Link from 'next/link';
import type { Project, ProjectView } from '@brain/shared';
import { ProjectCard } from '@/components/content/project-card';
import { ProjectStatusSelect } from '@/components/content/project-status-select';
import { Badge } from '@/components/ui/badge';
import { formatDate, kanbanStatuses, priorityLabels, projectStatusLabels } from '@/lib/content';

export function ProjectsView({ projects, view }: { projects: Project[]; view: ProjectView }) {
  if (view === 'list') {
    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-180 text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Projet</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Priorité</th>
              <th className="px-4 py-3 font-medium">Échéance</th>
              <th className="px-4 py-3 font-medium">Progression</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projects.map((project) => (
              <tr key={project.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/projects/${project.id}`}
                    className="font-medium text-[#111c3d] hover:underline"
                  >
                    {project.name}
                  </Link>
                  {project.category ? (
                    <p className="mt-1 text-xs text-slate-500">{project.category.name}</p>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline">{projectStatusLabels[project.status]}</Badge>
                </td>
                <td className="px-4 py-3">{priorityLabels[project.priority]}</td>
                <td className="px-4 py-3 text-slate-600">{formatDate(project.deadline)}</td>
                <td className="px-4 py-3">
                  <span className="font-medium">{project.progress}%</span>
                  <span className="ml-2 text-xs text-slate-500">
                    ({project.taskDone}/{project.taskTotal})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (view === 'kanban') {
    return (
      <div className="flex snap-x gap-4 overflow-x-auto pb-4">
        {kanbanStatuses.map((status) => {
          const items = projects.filter((project) => project.status === status);
          return (
            <section key={status} className="w-72 shrink-0 snap-start rounded-xl bg-slate-100 p-3">
              <header className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-medium text-[#111c3d]">
                  {projectStatusLabels[status]}
                </h2>
                <Badge variant="secondary">{items.length}</Badge>
              </header>
              <div className="space-y-3">
                {items.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <Link
                      href={`/projects/${project.id}`}
                      className="font-medium text-[#111c3d] hover:underline"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
                      {project.description || 'Aucune description.'}
                    </p>
                    <div className="my-3 flex items-center justify-between text-xs text-slate-500">
                      <span>{priorityLabels[project.priority]}</span>
                      <span>{project.progress}%</span>
                    </div>
                    <ProjectStatusSelect id={project.id} status={project.status} />
                  </article>
                ))}
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                    Aucun projet
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}

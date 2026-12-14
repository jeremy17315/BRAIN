import Link from 'next/link';
import type { Task, TaskView } from '@brain/shared';
import { TaskCard } from '@/components/productivity/task-card';
import { Badge } from '@/components/ui/badge';
import { formatDate, priorityLabels } from '@/lib/content';

const columns = [
  ['TODO', 'À faire'],
  ['IN_PROGRESS', 'En cours'],
  ['WAITING', 'En attente'],
  ['DONE', 'Terminé'],
  ['CANCELLED', 'Annulé'],
] as const;

export function TasksView({ tasks, view }: { tasks: Task[]; view: TaskView }) {
  if (view === 'kanban') {
    return (
      <div className="flex snap-x gap-4 overflow-x-auto pb-4">
        {columns.map(([status, label]) => {
          const items = tasks.filter((task) => task.status === status);
          return (
            <section key={status} className="w-72 shrink-0 snap-start rounded-xl bg-slate-100 p-3">
              <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-medium">
                {label}
                <Badge variant="secondary">{items.length}</Badge>
              </h2>
              <div className="space-y-3">
                {items.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-xs text-slate-400">
                    Aucune tâche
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
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-180 text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="px-4 py-3">Tâche</th>
            <th className="px-4 py-3">Projet</th>
            <th className="px-4 py-3">Priorité</th>
            <th className="px-4 py-3">Échéance</th>
            <th className="px-4 py-3">Progression</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr key={task.id}>
              <td className="px-4 py-3">
                <Link
                  href={`/tasks/${task.id}`}
                  className="font-medium text-[#111c3d] hover:underline"
                >
                  {task.title}
                </Link>
                <p className="mt-1 text-xs text-slate-500">{task.status}</p>
              </td>
              <td className="px-4 py-3">{task.project?.name ?? 'Indépendante'}</td>
              <td className="px-4 py-3">{priorityLabels[task.priority]}</td>
              <td className="px-4 py-3">{formatDate(task.dueDate)}</td>
              <td className="px-4 py-3">{task.progress}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

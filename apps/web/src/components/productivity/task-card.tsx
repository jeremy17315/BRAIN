import Link from 'next/link';
import type { Task, TaskStatus } from '@brain/shared';
import { taskStatusAction } from '@/app/(protected)/task-actions';
import { StatusSelect } from '@/components/sync/status-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels } from '@/lib/content';

const taskStatuses: [TaskStatus, string][] = [
  ['TODO', 'À faire'],
  ['IN_PROGRESS', 'En cours'],
  ['WAITING', 'En attente'],
  ['DONE', 'Terminé'],
  ['CANCELLED', 'Annulé'],
];

export function TaskCard({ task }: { task: Task }) {
  return (
    <Card className="bg-white">
      <CardHeader>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{priorityLabels[task.priority]}</Badge>
          {task.project ? <Badge variant="secondary">{task.project.name}</Badge> : null}
        </div>
        <CardTitle className="pt-2">
          <Link href={`/tasks/${task.id}`} className="hover:text-violet-700 hover:underline">
            {task.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-2 min-h-10 text-sm text-slate-600">
          {task.description || 'Aucune description.'}
        </p>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Échéance : {formatDate(task.dueDate)}</span>
          <span>{task.progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-violet-600"
            style={{ width: `${task.progress}%` }}
          />
        </div>
        <StatusSelect
          type="task"
          resource={task}
          title={task.title}
          options={taskStatuses}
          label="Modifier le statut"
          action={taskStatusAction}
        />
      </CardContent>
    </Card>
  );
}

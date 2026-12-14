import Link from 'next/link';
import type { Task } from '@brain/shared';
import { taskStatusAction } from '@/app/(protected)/task-actions';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels } from '@/lib/content';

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
        <form action={taskStatusAction.bind(null, task.id)}>
          <select
            name="status"
            defaultValue={task.status}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="h-8 w-full rounded-lg border border-input bg-white px-2 text-xs"
            aria-label="Modifier le statut"
          >
            <option value="TODO">À faire</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="WAITING">En attente</option>
            <option value="DONE">Terminé</option>
            <option value="CANCELLED">Annulé</option>
          </select>
        </form>
      </CardContent>
    </Card>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { deleteTaskAction } from '@/app/(protected)/task-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { SubTaskManager } from '@/components/productivity/subtask-manager';
import { TaskForm } from '@/components/productivity/task-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getProjects, getTask } from '@/lib/content-api';

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [task, projects] = await Promise.all([
    getTask(id),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  if (!task) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Badge variant="outline">{task.status}</Badge>
            <Badge variant="secondary">{priorityLabels[task.priority]}</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{task.title}</h1>
          <p className="text-sm text-slate-500">
            Échéance : {formatDate(task.dueDate)} · version {task.version}
          </p>
          {task.project ? (
            <Link
              href={`/projects/${task.project.id}`}
              className="text-sm text-violet-700 hover:underline"
            >
              Projet : {task.project.name}
            </Link>
          ) : null}
        </div>
        <ConfirmAction
          action={deleteTaskAction.bind(null, task.id)}
          operation={lifecycleOperation('task', task.id, 'delete', task.title)}
          version={task.version}
          variant="destructive"
          confirmation="Supprimer cette tâche et son association au projet ?"
        >
          <Trash2 /> Supprimer
        </ConfirmAction>
      </section>
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Détails de la tâche</CardTitle>
          <CardDescription>
            La progression est calculée depuis les sous-tâches ou le statut.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm task={task} projects={projects.items} />
        </CardContent>
      </Card>
      <Card className="bg-white">
        <CardContent className="pt-6">
          <SubTaskManager task={task} />
        </CardContent>
      </Card>
    </div>
  );
}

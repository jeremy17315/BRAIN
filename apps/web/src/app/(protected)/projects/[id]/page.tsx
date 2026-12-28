import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, Copy, Lightbulb, RotateCcw, Trash2 } from 'lucide-react';
import { projectLifecycleAction } from '@/app/(protected)/content-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { ProjectForm } from '@/components/content/project-form';
import { TaskCard } from '@/components/productivity/task-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBudget, formatDate, priorityLabels, projectStatusLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCategories, getProject, getTasks } from '@/lib/content-api';

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, categories, tasks] = await Promise.all([
    getProject(id),
    getCategories(),
    getTasks({ projectId: id, page: 1, pageSize: 100 }),
  ]);
  if (!project) {
    notFound();
  }
  const archived = project.status === 'ARCHIVED';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{projectStatusLabels[project.status]}</Badge>
            <Badge variant="secondary">{priorityLabels[project.priority]}</Badge>
            {project.category ? <Badge>{project.category.name}</Badge> : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{project.name}</h1>
          <p className="text-sm text-slate-500">
            Créé le {formatDate(project.createdAt)} · version {project.version}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ConfirmAction
            action={projectLifecycleAction.bind(null, project.id, 'duplicate')}
            operation={lifecycleOperation('project', project.id, 'duplicate', project.name)}
            version={project.version}
          >
            <Copy /> Dupliquer
          </ConfirmAction>
          <ConfirmAction
            action={projectLifecycleAction.bind(null, project.id, archived ? 'restore' : 'archive')}
            operation={lifecycleOperation(
              'project',
              project.id,
              archived ? 'restore' : 'archive',
              project.name,
            )}
            version={project.version}
          >
            {archived ? <RotateCcw /> : <Archive />} {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <ConfirmAction
            action={projectLifecycleAction.bind(null, project.id, 'delete')}
            operation={lifecycleOperation('project', project.id, 'delete', project.name)}
            version={project.version}
            confirmation="Supprimer ce projet de vos listes ? Les relations avec l’idée et les données associées seront conservées."
            variant="destructive"
          >
            <Trash2 /> Supprimer
          </ConfirmAction>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-4">
        <Card className="bg-white md:col-span-2">
          <CardHeader>
            <CardTitle>Progression automatique</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-semibold text-[#111c3d]">{project.progress}%</span>
              <span className="text-sm text-slate-500">
                {project.taskDone} / {project.taskTotal} tâches
              </span>
            </div>
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={project.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full bg-violet-600" style={{ width: `${project.progress}%` }} />
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Calcul : tâches terminées / tâches non annulées. Aucun pourcentage manuel.
            </p>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Dates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>Début : {formatDate(project.startDate)}</p>
            <p>Limite : {formatDate(project.deadline)}</p>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Budget</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600">
            {formatBudget(project.budget)}
          </CardContent>
        </Card>
      </section>

      {project.originIdea ? (
        <Link
          href={`/ideas/${project.originIdea.id}`}
          className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 text-violet-900 hover:bg-violet-100"
        >
          <Lightbulb className="size-5" />
          <span>
            <span className="block text-xs">Idée d’origine</span>
            <span className="font-medium">{project.originIdea.title}</span>
          </span>
        </Link>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-[#111c3d]">Tâches associées ({tasks.total})</h2>
          <Button
            variant="outline"
            size="sm"
            render={<Link href={`/tasks/new?projectId=${project.id}`} />}
          >
            Ajouter une tâche
          </Button>
        </div>
        {tasks.items.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tasks.items.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            Aucune tâche associée. La progression reste à 0 tant qu’aucune tâche n’est créée.
          </p>
        )}
      </section>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Fiche détaillée</CardTitle>
          <CardDescription>
            Les modifications sont enregistrées via l’API avec contrôle du propriétaire.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm project={project} categories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}

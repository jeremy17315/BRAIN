import Link from 'next/link';
import { Archive, ArrowUpRight, Copy, RotateCcw } from 'lucide-react';
import type { Project } from '@brain/shared';
import { projectLifecycleAction } from '@/app/(protected)/content-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels, projectStatusLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';

export function ProjectCard({ project }: { project: Project }) {
  const archived = project.status === 'ARCHIVED';
  return (
    <Card className="bg-white transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{projectStatusLabels[project.status]}</Badge>
          <Badge
            variant={
              project.priority === 'URGENT' || project.priority === 'HIGH'
                ? 'destructive'
                : 'secondary'
            }
          >
            {priorityLabels[project.priority]}
          </Badge>
        </div>
        <CardTitle className="pt-2 text-lg">
          <Link href={`/projects/${project.id}`} className="hover:text-violet-700 hover:underline">
            {project.name}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-3 min-h-12 text-sm leading-6 text-slate-600">
          {project.description || 'Aucune description. Ouvrez la fiche pour compléter le projet.'}
        </p>
        <div>
          <div className="mb-1.5 flex justify-between text-xs text-slate-500">
            <span>Progression calculée</span>
            <span>{project.progress}%</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={project.progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-violet-600"
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {project.taskDone} tâche(s) terminée(s) sur {project.taskTotal}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {project.category ? <Badge variant="secondary">{project.category.name}</Badge> : null}
          {project.tags.slice(0, 4).map((tag) => (
            <Badge key={tag.id} variant="outline">
              #{tag.name}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3 text-xs text-slate-500">
        <span>Échéance : {formatDate(project.deadline)}</span>
        <div className="flex gap-1">
          <ConfirmAction
            action={projectLifecycleAction.bind(null, project.id, 'duplicate')}
            operation={lifecycleOperation('project', project.id, 'duplicate', project.name)}
            version={project.version}
            variant="ghost"
            size="xs"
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
            variant="ghost"
            size="xs"
          >
            {archived ? <RotateCcw /> : <Archive />}
            {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 px-1 font-medium text-slate-700 hover:underline"
          >
            Ouvrir <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}

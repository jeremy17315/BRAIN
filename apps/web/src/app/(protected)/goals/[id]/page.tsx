import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, RotateCcw, Trash2 } from 'lucide-react';
import { goalLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { GoalForm } from '@/components/productivity/goal-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCategories, getGoal, getProjects } from '@/lib/content-api';

export default async function GoalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [goal, categories, projects] = await Promise.all([
    getGoal(id),
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  if (!goal) notFound();
  const archived = goal.status === 'ARCHIVED';
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Badge variant="outline">{goal.status}</Badge>
            <Badge variant="secondary">{priorityLabels[goal.priority]}</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{goal.title}</h1>
          <p className="text-sm text-slate-500">
            Cible : {formatDate(goal.targetDate)} · {goal.progress}%
          </p>
        </div>
        <div className="flex gap-2">
          <ConfirmAction
            action={goalLifecycleAction.bind(null, goal.id, archived ? 'restore' : 'archive')}
            operation={lifecycleOperation(
              'goal',
              goal.id,
              archived ? 'restore' : 'archive',
              goal.title,
            )}
            version={goal.version}
          >
            {archived ? <RotateCcw /> : <Archive />}
            {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <ConfirmAction
            action={goalLifecycleAction.bind(null, goal.id, 'delete')}
            operation={lifecycleOperation('goal', goal.id, 'delete', goal.title)}
            version={goal.version}
            variant="destructive"
            confirmation="Supprimer cet objectif ?"
          >
            <Trash2 /> Supprimer
          </ConfirmAction>
        </div>
      </section>
      {goal.projects.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {goal.projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800 hover:bg-violet-100"
            >
              {project.name}
            </Link>
          ))}
        </div>
      ) : null}
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Détails de l’objectif</CardTitle>
          <CardDescription>
            La progression d’un objectif est une évaluation manuelle, distincte de la progression
            calculée des projets.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GoalForm goal={goal} categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}

import Link from 'next/link';
import { Archive, RotateCcw } from 'lucide-react';
import type { Goal } from '@brain/shared';
import { goalLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, priorityLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';

const statusLabels = {
  NOT_STARTED: 'Non commencé',
  IN_PROGRESS: 'En cours',
  ON_HOLD: 'En pause',
  ACHIEVED: 'Atteint',
  ABANDONED: 'Abandonné',
  ARCHIVED: 'Archivé',
};

export function GoalCard({ goal }: { goal: Goal }) {
  const archived = goal.status === 'ARCHIVED';
  return (
    <Card className="bg-white">
      <CardHeader>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{statusLabels[goal.status]}</Badge>
          <Badge variant="secondary">{priorityLabels[goal.priority]}</Badge>
        </div>
        <CardTitle className="pt-2">
          <Link href={`/goals/${goal.id}`} className="hover:text-violet-700 hover:underline">
            {goal.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-3 text-sm leading-6 text-slate-600">
          {goal.description || 'Aucune description.'}
        </p>
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>Progression</span>
            <span>{goal.progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${goal.progress}%` }}
            />
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Cible : {formatDate(goal.targetDate)} · {goal.projects.length} projet(s)
        </p>
      </CardContent>
      <CardFooter className="justify-end">
        <ConfirmAction
          action={goalLifecycleAction.bind(null, goal.id, archived ? 'restore' : 'archive')}
          operation={lifecycleOperation(
            'goal',
            goal.id,
            archived ? 'restore' : 'archive',
            goal.title,
          )}
          version={goal.version}
          variant="ghost"
          size="xs"
        >
          {archived ? <RotateCcw /> : <Archive />}
          {archived ? 'Restaurer' : 'Archiver'}
        </ConfirmAction>
      </CardFooter>
    </Card>
  );
}

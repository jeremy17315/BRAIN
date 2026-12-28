import Link from 'next/link';
import { Archive, ArrowUpRight, FolderInput, RotateCcw } from 'lucide-react';
import type { Idea } from '@brain/shared';
import { ideaLifecycleAction } from '@/app/(protected)/content-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, ideaStatusLabels, priorityLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';

export function IdeaCard({ idea }: { idea: Idea }) {
  const archived = idea.status === 'ARCHIVED';
  return (
    <Card className="bg-white transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{ideaStatusLabels[idea.status]}</Badge>
          <Badge
            variant={
              idea.priority === 'URGENT' || idea.priority === 'HIGH' ? 'destructive' : 'secondary'
            }
          >
            {priorityLabels[idea.priority]}
          </Badge>
        </div>
        <CardTitle className="pt-2 text-lg">
          <Link href={`/ideas/${idea.id}`} className="hover:text-violet-700 hover:underline">
            {idea.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-3 min-h-12 text-sm leading-6 text-slate-600">
          {idea.description || 'Aucune description. Ouvrez la fiche pour compléter cette idée.'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {idea.category ? <Badge variant="secondary">{idea.category.name}</Badge> : null}
          {idea.tags.map((tag) => (
            <Badge key={tag.id} variant="outline">
              #{tag.name}
            </Badge>
          ))}
        </div>
        {idea.transformedProject ? (
          <Link
            href={`/projects/${idea.transformedProject.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:underline"
          >
            <FolderInput className="size-4" /> {idea.transformedProject.name}
          </Link>
        ) : null}
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3 text-xs text-slate-500">
        <span>Modifiée le {formatDate(idea.updatedAt)}</span>
        <div className="flex gap-2">
          <ConfirmAction
            action={ideaLifecycleAction.bind(null, idea.id, archived ? 'restore' : 'archive')}
            operation={lifecycleOperation(
              'idea',
              idea.id,
              archived ? 'restore' : 'archive',
              idea.title,
            )}
            version={idea.version}
            variant="ghost"
            size="xs"
          >
            {archived ? <RotateCcw /> : <Archive />}
            {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <Link
            href={`/ideas/${idea.id}`}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline"
          >
            Ouvrir <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}

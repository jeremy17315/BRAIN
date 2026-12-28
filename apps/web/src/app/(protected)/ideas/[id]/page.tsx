import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, FolderInput, RotateCcw, Trash2 } from 'lucide-react';
import { ideaLifecycleAction } from '@/app/(protected)/content-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { IdeaForm } from '@/components/content/idea-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, ideaStatusLabels, priorityLabels } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCategories, getIdea } from '@/lib/content-api';

export default async function IdeaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [idea, categories] = await Promise.all([getIdea(id), getCategories()]);
  if (!idea) {
    notFound();
  }
  const archived = idea.status === 'ARCHIVED';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{ideaStatusLabels[idea.status]}</Badge>
            <Badge variant="secondary">{priorityLabels[idea.priority]}</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{idea.title}</h1>
          <p className="text-sm text-slate-500">
            Créée le {formatDate(idea.createdAt)} · version {idea.version}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!idea.transformedProject && !archived ? (
            <Button
              className="bg-violet-700 text-white hover:bg-violet-800"
              render={<Link href={`/ideas/${idea.id}/transform`} />}
            >
              <FolderInput /> Transformer en projet
            </Button>
          ) : null}
          {idea.transformedProject ? (
            <Button
              variant="outline"
              render={<Link href={`/projects/${idea.transformedProject.id}`} />}
            >
              <FolderInput /> Voir le projet
            </Button>
          ) : null}
          <ConfirmAction
            action={ideaLifecycleAction.bind(null, idea.id, archived ? 'restore' : 'archive')}
            operation={lifecycleOperation(
              'idea',
              idea.id,
              archived ? 'restore' : 'archive',
              idea.title,
            )}
            version={idea.version}
          >
            {archived ? <RotateCcw /> : <Archive />} {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <ConfirmAction
            action={ideaLifecycleAction.bind(null, idea.id, 'delete')}
            operation={lifecycleOperation('idea', idea.id, 'delete', idea.title)}
            version={idea.version}
            confirmation="Supprimer cette idée ? Elle ne sera plus visible dans vos listes. Le projet lié sera conservé."
            variant="destructive"
          >
            <Trash2 /> Supprimer
          </ConfirmAction>
        </div>
      </section>
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Fiche de l’idée</CardTitle>
        </CardHeader>
        <CardContent>
          <IdeaForm idea={idea} categories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}

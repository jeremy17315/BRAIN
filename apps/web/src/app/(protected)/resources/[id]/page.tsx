import { notFound } from 'next/navigation';
import { Archive, ExternalLink, RotateCcw, Trash2 } from 'lucide-react';
import { resourceLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { AttachmentManager } from '@/components/productivity/attachment-manager';
import { ResourceForm } from '@/components/productivity/resource-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCategories, getProjects, getResource } from '@/lib/content-api';

export default async function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [resource, categories, projects] = await Promise.all([
    getResource(id),
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  if (!resource) notFound();
  const archived = Boolean(resource.archivedAt);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Badge>{resource.type}</Badge>
            {resource.project ? <Badge variant="outline">{resource.project.name}</Badge> : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{resource.title}</h1>
          <p className="text-sm text-slate-500">Modifiée le {formatDate(resource.updatedAt)}</p>
          {resource.url ? (
            <Button
              variant="outline"
              size="sm"
              render={<a href={resource.url} target="_blank" rel="noreferrer" />}
            >
              <ExternalLink /> Ouvrir le lien
            </Button>
          ) : null}
        </div>
        <div className="flex gap-2">
          <ConfirmAction
            action={resourceLifecycleAction.bind(
              null,
              resource.id,
              archived ? 'restore' : 'archive',
            )}
            operation={lifecycleOperation(
              'resource',
              resource.id,
              archived ? 'restore' : 'archive',
              resource.title,
            )}
            version={resource.version}
          >
            {archived ? <RotateCcw /> : <Archive />}
            {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <ConfirmAction
            action={resourceLifecycleAction.bind(null, resource.id, 'delete')}
            operation={lifecycleOperation('resource', resource.id, 'delete', resource.title)}
            version={resource.version}
            variant="destructive"
            confirmation="Supprimer cette ressource et ses fichiers ?"
          >
            <Trash2 /> Supprimer
          </ConfirmAction>
        </div>
      </section>
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Détails de la ressource</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceForm resource={resource} categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
      <Card className="bg-white">
        <CardContent className="pt-6">
          <AttachmentManager
            parent={{ resourceId: resource.id }}
            attachments={resource.attachments}
          />
        </CardContent>
      </Card>
    </div>
  );
}

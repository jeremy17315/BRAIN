import Link from 'next/link';
import { Archive, ExternalLink, RotateCcw } from 'lucide-react';
import type { Resource } from '@brain/shared';
import { resourceLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { lifecycleOperation } from '@/lib/operations';

const typeLabels = {
  LINK: 'Lien',
  DOCUMENTATION: 'Documentation',
  GITHUB_REPOSITORY: 'GitHub',
  IMAGE: 'Image',
  PDF: 'PDF',
  FILE: 'Fichier',
  OTHER: 'Autre',
};

export function ResourceCard({ resource }: { resource: Resource }) {
  const archived = Boolean(resource.archivedAt);
  return (
    <Card className="bg-white">
      <CardHeader>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{typeLabels[resource.type]}</Badge>
          {resource.project ? <Badge variant="outline">{resource.project.name}</Badge> : null}
        </div>
        <CardTitle className="pt-2">
          <Link
            href={`/resources/${resource.id}`}
            className="hover:text-violet-700 hover:underline"
          >
            {resource.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="line-clamp-3 text-sm leading-6 text-slate-600">
          {resource.description || 'Aucune description.'}
        </p>
        {resource.url ? (
          <a
            href={resource.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 truncate text-sm text-violet-700 hover:underline"
          >
            <ExternalLink className="size-4 shrink-0" />
            {resource.url}
          </a>
        ) : null}
        <p className="text-xs text-slate-500">{resource.attachments.length} pièce(s) jointe(s)</p>
      </CardContent>
      <CardFooter className="justify-end">
        <ConfirmAction
          action={resourceLifecycleAction.bind(null, resource.id, archived ? 'restore' : 'archive')}
          operation={lifecycleOperation(
            'resource',
            resource.id,
            archived ? 'restore' : 'archive',
            resource.title,
          )}
          version={resource.version}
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

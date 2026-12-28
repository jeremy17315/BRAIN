import { RotateCcw, Trash2 } from 'lucide-react';
import type { ArchiveType } from '@brain/shared';
import { purgeArchiveAction } from '@/app/(protected)/archive-actions';
import {
  goalLifecycleAction,
  noteLifecycleAction,
  resourceLifecycleAction,
} from '@/app/(protected)/knowledge-actions';
import { ideaLifecycleAction, projectLifecycleAction } from '@/app/(protected)/content-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { lifecycleOperation } from '@/lib/operations';

const actions = {
  IDEA: ideaLifecycleAction,
  PROJECT: projectLifecycleAction,
  NOTE: noteLifecycleAction,
  RESOURCE: resourceLifecycleAction,
  GOAL: goalLifecycleAction,
};

const resourceTypes = {
  IDEA: 'idea',
  PROJECT: 'project',
  NOTE: 'note',
  RESOURCE: 'resource',
  GOAL: 'goal',
} as const;

export function ArchiveSection({
  type,
  title,
  items,
}: {
  type: ArchiveType;
  title: string;
  items: { id: string; title: string; subtitle?: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle>
          {title} ({items.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-[#111c3d]">{item.title}</p>
              {item.subtitle ? (
                <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
              ) : null}
            </div>
            <ConfirmAction
              action={actions[type].bind(null, item.id, 'restore')}
              operation={lifecycleOperation(resourceTypes[type], item.id, 'restore', item.title)}
              size="xs"
            >
              <RotateCcw /> Restaurer
            </ConfirmAction>
            <ConfirmAction
              action={purgeArchiveAction.bind(null, type, item.id)}
              size="xs"
              variant="destructive"
              confirmation="Suppression DÉFINITIVE. Cette action est irréversible. Continuer ?"
            >
              <Trash2 /> Supprimer
            </ConfirmAction>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

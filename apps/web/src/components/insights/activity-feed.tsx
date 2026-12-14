import Link from 'next/link';
import type { Activity } from '@brain/shared';
import { actionLabels, entityLabels, resourceHref } from '@/lib/insights';
import { formatDate } from '@/lib/content';

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-500">
        Aucune activité enregistrée pour le moment. Les nouvelles mutations apparaîtront ici.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const action = activity.action.split('.').pop() ?? activity.action;
        const title = typeof activity.metadata?.title === 'string' ? activity.metadata.title : null;
        return (
          <Link
            key={activity.id}
            href={resourceHref(activity.entityType, activity.entityId, activity.metadata)}
            className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
          >
            <span className="mt-1 size-2 rounded-full bg-violet-500" />
            <span className="min-w-0 flex-1">
              <span className="text-sm font-medium text-[#111c3d]">
                {entityLabels[activity.entityType]} · {actionLabels[action] ?? action}
              </span>
              {title ? (
                <span className="block truncate text-sm text-slate-600">{title}</span>
              ) : null}
              <span className="block text-xs text-slate-400">{formatDate(activity.createdAt)}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

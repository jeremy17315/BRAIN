'use client';

import type { ProjectStatus } from '@brain/shared';
import { updateProjectStatusAction } from '@/app/(protected)/content-actions';
import { projectStatusLabels } from '@/lib/content';

export function ProjectStatusSelect({ id, status }: { id: string; status: ProjectStatus }) {
  return (
    <form action={updateProjectStatusAction.bind(null, id)}>
      <select
        name="status"
        defaultValue={status}
        aria-label="Modifier le statut du projet"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-8 w-full rounded-lg border border-input bg-white px-2 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {Object.entries(projectStatusLabels)
          .filter(([value]) => value !== 'ARCHIVED')
          .map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
      </select>
    </form>
  );
}

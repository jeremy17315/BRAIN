import type { Project } from '@brain/shared';
import { updateProjectStatusAction } from '@/app/(protected)/content-actions';
import { StatusSelect } from '@/components/sync/status-select';
import { projectStatusLabels } from '@/lib/content';

const statuses = Object.entries(projectStatusLabels).filter(([status]) => status !== 'ARCHIVED');

export function ProjectStatusSelect({ project }: { project: Project }) {
  return (
    <StatusSelect
      type="project"
      resource={project}
      title={project.name}
      options={statuses}
      label="Modifier le statut du projet"
      action={updateProjectStatusAction}
    />
  );
}

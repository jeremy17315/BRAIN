import type { IdeaStatus, Priority, ProjectStatus } from '@brain/shared';

export const priorityLabels: Record<Priority, string> = {
  LOW: 'Basse',
  MEDIUM: 'Moyenne',
  HIGH: 'Haute',
  URGENT: 'Urgente',
};

export const ideaStatusLabels: Record<IdeaStatus, string> = {
  NEW: 'Nouvelle idée',
  TO_STUDY: 'À étudier',
  PLANNED: 'Planifiée',
  TRANSFORMED: 'Transformée en projet',
  ABANDONED: 'Abandonnée',
  ARCHIVED: 'Archivée',
};

export const projectStatusLabels: Record<ProjectStatus, string> = {
  IDEA: 'Idée',
  TO_PLAN: 'À planifier',
  PLANNED: 'Planifié',
  IN_PROGRESS: 'En cours',
  ON_HOLD: 'En pause',
  COMPLETED: 'Terminé',
  ABANDONED: 'Abandonné',
  ARCHIVED: 'Archivé',
};

export const kanbanStatuses: ProjectStatus[] = [
  'IDEA',
  'TO_PLAN',
  'PLANNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'ABANDONED',
];

export function formatDate(value: string | null): string {
  if (!value) {
    return 'Non définie';
  }
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value));
}

export function toDateTimeLocal(value: string | null): string {
  return value ? new Date(value).toISOString().slice(0, 16) : '';
}

export function formatBudget(value: number | null): string {
  if (value === null) {
    return 'Non défini';
  }
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);
}

interface ProjectOption {
  id: string;
  name: string;
}

/**
 * Projets proposés dans un formulaire, plus ceux déjà liés : un projet archivé
 * est absent de la liste, et enregistrer le formulaire effacerait sinon le lien.
 */
export function withLinkedProjects(
  projects: ProjectOption[],
  linked: ProjectOption | ProjectOption[] | null | undefined,
): ProjectOption[] {
  const missing = [linked ?? []]
    .flat()
    .filter((project) => !projects.some((candidate) => candidate.id === project.id));
  return [...projects, ...missing];
}

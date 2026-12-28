import { ideaStatusLabels, priorityLabels, projectStatusLabels, toDateTimeLocal } from '../content';
import type { FormFields } from '../operations';

type Body = Record<string, unknown>;

/**
 * Champs de `current` qui diffèrent de `baseline`. N'envoyer que ceux-là évite
 * d'écraser, avec d'anciennes valeurs, ce qui a changé ailleurs entre-temps.
 */
export function changedFields(baseline: Body, current: Body): Body {
  return Object.fromEntries(
    Object.entries(current).filter(
      ([name, value]) =>
        value !== undefined && JSON.stringify(value) !== JSON.stringify(baseline[name]),
    ),
  );
}

/** Valeurs à remettre dans un formulaire pour refléter une modification en attente. */
export function bodyToFields(body: Body): FormFields {
  const fields: FormFields = {};
  for (const [name, value] of Object.entries(body)) {
    if (value === undefined) continue;
    if (value === null) fields[name] = '';
    else if (typeof value === 'boolean') fields[name] = value;
    else if (Array.isArray(value)) {
      const items = value.map(String);
      fields[name] = name === 'projectIds' ? items : items.join(', ');
    } else fields[name] = isDateTime(value) ? toDateTimeLocal(value) : String(value);
  }
  return fields;
}

function isDateTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value);
}

const FIELD_LABELS: Record<string, string> = {
  title: 'Titre',
  name: 'Nom',
  description: 'Description',
  notes: 'Notes',
  content: 'Contenu',
  objective: 'Objectif',
  coverImageUrl: 'Image de couverture',
  categoryId: 'Catégorie',
  projectId: 'Projet',
  projectIds: 'Projets liés',
  priority: 'Priorité',
  status: 'Statut',
  startDate: 'Début',
  dueDate: 'Échéance',
  deadline: 'Échéance',
  targetDate: 'Date cible',
  startAt: 'Début',
  endAt: 'Fin',
  allDay: 'Journée entière',
  location: 'Lieu',
  budget: 'Budget',
  technologies: 'Technologies',
  tags: 'Tags',
  estimatedMinutes: 'Temps estimé (minutes)',
  actualMinutes: 'Temps passé (minutes)',
  progress: 'Progression',
  type: 'Type',
  url: 'Adresse',
  color: 'Couleur',
  icon: 'Icône',
  isCompleted: 'Terminée',
  remindAt: 'Date du rappel',
};

const VALUE_LABELS: Record<string, string> = {
  ...ideaStatusLabels,
  ...projectStatusLabels,
  ...priorityLabels,
  TODO: 'À faire',
  WAITING: 'En attente',
  DONE: 'Terminé',
  CANCELLED: 'Annulé',
  NOT_STARTED: 'Non commencé',
  ACHIEVED: 'Atteint',
};

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'vide';
  if (typeof value === 'boolean') return value ? 'oui' : 'non';
  if (Array.isArray(value)) return value.length > 0 ? value.map(String).join(', ') : 'vide';
  if (isDateTime(value)) return toDateTimeLocal(value).replace('T', ' ');
  return VALUE_LABELS[String(value)] ?? String(value);
}

function serverValue(name: string, resource: Body): unknown {
  const nameOf = (item: unknown) => (item as { name?: string } | null)?.name;
  if (name === 'categoryId') return nameOf(resource.category);
  if (name === 'projectId') return nameOf(resource.project);
  if (name === 'projectIds') return (resource.projects as unknown[] | undefined)?.map(nameOf);
  if (name === 'tags') return (resource.tags as unknown[] | undefined)?.map(nameOf);
  return resource[name];
}

export interface FieldChange {
  name: string;
  label: string;
  mine: string;
  /** Valeur enregistrée sur le serveur, si elle a pu être lue. */
  theirs: string | null;
}

/** Décrit une modification champ par champ, pour que l'utilisateur puisse choisir. */
export function describeChanges(body: Body | undefined, resource: Body | null): FieldChange[] {
  return Object.entries(body ?? {})
    .filter(([name, value]) => value !== undefined && name in FIELD_LABELS)
    .map(([name, value]) => ({
      name,
      label: FIELD_LABELS[name]!,
      // Seul l'identifiant de la catégorie ou du projet est connu ici, pas son nom.
      mine: /Ids?$/.test(name) && value !== null ? 'modifié' : display(value),
      theirs: resource ? display(serverValue(name, resource)) : null,
    }));
}

import type { EntityType, SearchableEntityType } from '@brain/shared';

export const entityLabels: Record<EntityType, string> = {
  CATEGORY: 'Catégorie',
  IDEA: 'Idée',
  PROJECT: 'Projet',
  TASK: 'Tâche',
  SUBTASK: 'Sous-tâche',
  GOAL: 'Objectif',
  NOTE: 'Note',
  RESOURCE: 'Ressource',
  CALENDAR_EVENT: 'Événement',
  REMINDER: 'Rappel',
  ATTACHMENT: 'Pièce jointe',
  TAG: 'Tag',
};

export const actionLabels: Record<string, string> = {
  created: 'Création',
  updated: 'Modification',
  deleted: 'Suppression',
  archived: 'Archivage',
  restored: 'Restauration',
  transformed: 'Transformation',
  duplicated: 'Duplication',
  uploaded: 'Ajout de fichier',
  cancelled: 'Annulation',
};

export function resourceHref(
  type: EntityType,
  id: string,
  metadata?: Record<string, unknown> | null,
): string {
  switch (type) {
    case 'IDEA':
      return `/ideas/${id}`;
    case 'PROJECT':
      return `/projects/${id}`;
    case 'TASK':
      return `/tasks/${id}`;
    case 'SUBTASK':
      return metadata?.taskId ? `/tasks/${metadata.taskId}` : '/tasks';
    case 'GOAL':
      return `/goals/${id}`;
    case 'NOTE':
      return `/notes/${id}`;
    case 'RESOURCE':
      return `/resources/${id}`;
    case 'CALENDAR_EVENT':
      return `/calendar/events/${id}`;
    case 'REMINDER':
      return '/reminders';
    case 'ATTACHMENT':
      return `/api/attachments/${id}/download`;
    case 'CATEGORY':
      return '/categories';
    case 'TAG':
      return '/ideas';
  }
}

export function searchHref(type: SearchableEntityType, id: string): string {
  return resourceHref(type, id);
}

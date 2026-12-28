import type {
  CalendarEvent,
  Category,
  Goal,
  Idea,
  Note,
  Project,
  Resource,
  SyncOperation,
  SyncRequest,
  SyncResourceType,
  Task,
} from '@brain/shared';
import { toDateTimeLocal } from './content';

/**
 * Traduit les formulaires et les boutons en appels de l'API.
 *
 * Partagé par les Server Actions (envoi immédiat) et par le navigateur (file
 * d'attente hors ligne) : une modification rejouée est ainsi identique à celle
 * qui aurait été envoyée en ligne.
 */

/** Champ ajouté aux formulaires pour transmettre la clé d'idempotence aux Server Actions. */
export const OPERATION_ID_FIELD = 'operationId';

export const RESOURCE_PATHS: Record<SyncResourceType, string> = {
  idea: '/ideas',
  project: '/projects',
  task: '/tasks',
  goal: '/goals',
  note: '/notes',
  resource: '/resources',
  category: '/categories',
  reminder: '/reminders',
  calendarEvent: '/calendar/events',
};

const NOUNS: Record<SyncResourceType, string> = {
  idea: 'l’idée',
  project: 'le projet',
  task: 'la tâche',
  goal: 'l’objectif',
  note: 'la note',
  resource: 'la ressource',
  category: 'la catégorie',
  reminder: 'le rappel',
  calendarEvent: 'l’événement',
};

const VERBS: Record<SyncOperation, string> = {
  create: 'Créer',
  update: 'Modifier',
  archive: 'Archiver',
  restore: 'Restaurer',
  duplicate: 'Dupliquer',
  transform: 'Transformer',
  delete: 'Supprimer',
};

function describe(operation: SyncOperation, type: SyncResourceType, title: string): string {
  const action = `${VERBS[operation]} ${NOUNS[type]}`;
  return title ? `${action} « ${title} »` : action;
}

function value(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

function list(formData: FormData, name: string): string[] {
  return value(formData, name)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function numeric(formData: FormData, name: string): number | undefined {
  const input = value(formData, name);
  return input === '' ? undefined : Number(input);
}

/**
 * Lit un champ `datetime-local` en UTC, comme `toDateTimeLocal` l'affiche.
 * Sans le « Z », le navigateur appliquerait son propre fuseau horaire.
 */
function dateTime(formData: FormData, name: string): string | undefined {
  const input = value(formData, name);
  if (!input) return undefined;
  const date = new Date(/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(input) ? `${input}Z` : input);
  return Number.isNaN(date.getTime()) ? input : date.toISOString();
}

type BodyBuilder = (formData: FormData, empty: null | undefined) => Record<string, unknown>;

/** `empty` : un champ vidé efface la valeur (`null`) en modification, et est omis en création. */
function saveOperation(
  type: SyncResourceType,
  titleField: string,
  build: BodyBuilder,
): (formData: FormData) => SyncRequest {
  return (formData) => {
    const id = value(formData, 'id');
    const operation = id ? 'update' : 'create';
    const path = RESOURCE_PATHS[type];
    return {
      operation,
      resourceType: type,
      resourceId: id || null,
      endpoint: id ? `${path}/${encodeURIComponent(id)}` : path,
      method: id ? 'PATCH' : 'POST',
      body: build(formData, id ? null : undefined),
      label: describe(operation, type, value(formData, titleField)),
    };
  };
}

function projectBody(formData: FormData, empty: null | undefined) {
  return {
    name: value(formData, 'name'),
    description: value(formData, 'description'),
    objective: value(formData, 'objective'),
    coverImageUrl: value(formData, 'coverImageUrl') || empty,
    categoryId: value(formData, 'categoryId') || empty,
    priority: value(formData, 'priority') || undefined,
    status: value(formData, 'status') || undefined,
    startDate: value(formData, 'startDate') || empty,
    deadline: value(formData, 'deadline') || empty,
    budget: numeric(formData, 'budget'),
    technologies: list(formData, 'technologies'),
    tags: list(formData, 'tags'),
  };
}

export const quickIdeaOperation = saveOperation('idea', 'title', (formData) => ({
  title: value(formData, 'title'),
}));

export const saveIdeaOperation = saveOperation('idea', 'title', (formData, empty) => ({
  title: value(formData, 'title'),
  description: value(formData, 'description'),
  notes: value(formData, 'notes'),
  categoryId: value(formData, 'categoryId') || empty,
  priority: value(formData, 'priority') || undefined,
  status: value(formData, 'status') || undefined,
  tags: list(formData, 'tags'),
}));

export const saveProjectOperation = saveOperation('project', 'name', projectBody);

export const saveCategoryOperation = saveOperation('category', 'name', (formData) => ({
  name: value(formData, 'name'),
  color: value(formData, 'color') || undefined,
  icon: value(formData, 'icon') || undefined,
}));

export const saveTaskOperation = saveOperation('task', 'title', (formData, empty) => ({
  title: value(formData, 'title'),
  description: value(formData, 'description'),
  projectId: value(formData, 'projectId') || empty,
  priority: value(formData, 'priority') || undefined,
  status: value(formData, 'status') || undefined,
  startDate: dateTime(formData, 'startDate') ?? empty,
  dueDate: dateTime(formData, 'dueDate') ?? empty,
  estimatedMinutes: numeric(formData, 'estimatedMinutes'),
  actualMinutes: numeric(formData, 'actualMinutes'),
  position: numeric(formData, 'position'),
  tags: list(formData, 'tags'),
}));

export const saveNoteOperation = saveOperation('note', 'title', (formData, empty) => ({
  title: value(formData, 'title'),
  content: value(formData, 'content'),
  categoryId: value(formData, 'categoryId') || empty,
  projectId: value(formData, 'projectId') || empty,
  tags: list(formData, 'tags'),
}));

export const saveResourceOperation = saveOperation('resource', 'title', (formData, empty) => ({
  type: value(formData, 'type'),
  title: value(formData, 'title'),
  description: value(formData, 'description'),
  url: value(formData, 'url') || empty,
  categoryId: value(formData, 'categoryId') || empty,
  projectId: value(formData, 'projectId') || empty,
}));

export const saveGoalOperation = saveOperation('goal', 'title', (formData, empty) => ({
  title: value(formData, 'title'),
  description: value(formData, 'description'),
  categoryId: value(formData, 'categoryId') || empty,
  startDate: value(formData, 'startDate') || empty,
  targetDate: value(formData, 'targetDate') || empty,
  priority: value(formData, 'priority') || undefined,
  status: value(formData, 'status') || undefined,
  progress: numeric(formData, 'progress'),
  projectIds: formData.getAll('projectIds').map(String),
}));

export const saveCalendarEventOperation = saveOperation(
  'calendarEvent',
  'title',
  (formData, empty) => ({
    title: value(formData, 'title'),
    description: value(formData, 'description'),
    location: value(formData, 'location'),
    projectId: value(formData, 'projectId') || empty,
    categoryId: value(formData, 'categoryId') || empty,
    startAt: dateTime(formData, 'startAt'),
    endAt: dateTime(formData, 'endAt') ?? empty,
    allDay: formData.get('allDay') === 'on',
  }),
);

export const createReminderOperation = saveOperation('reminder', 'title', (formData) => ({
  title: value(formData, 'title'),
  remindAt: dateTime(formData, 'remindAt'),
  channel: value(formData, 'channel') || undefined,
  [value(formData, 'targetType')]: value(formData, 'targetId'),
}));

export function transformIdeaOperation(formData: FormData): SyncRequest {
  const id = value(formData, 'id');
  return {
    operation: 'transform',
    resourceType: 'idea',
    resourceId: id,
    endpoint: `/ideas/${encodeURIComponent(id)}/transform`,
    method: 'POST',
    body: projectBody(formData, undefined),
    label: describe('transform', 'idea', value(formData, 'name')),
  };
}

export function statusOperation(
  type: 'project' | 'task',
  id: string,
  formData: FormData,
  title = '',
): SyncRequest {
  return {
    operation: 'update',
    resourceType: type,
    resourceId: id,
    endpoint: `${RESOURCE_PATHS[type]}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body: { status: value(formData, 'status') },
    label: describe('update', type, title),
  };
}

export type LifecycleOperation = 'archive' | 'restore' | 'delete' | 'duplicate';

export function lifecycleOperation(
  type: SyncResourceType,
  id: string,
  operation: LifecycleOperation,
  title = '',
): SyncRequest {
  const path = `${RESOURCE_PATHS[type]}/${encodeURIComponent(id)}`;
  return {
    operation,
    resourceType: type,
    resourceId: id,
    endpoint: operation === 'delete' ? path : `${path}/${operation}`,
    method: operation === 'delete' ? 'DELETE' : 'POST',
    label: describe(operation, type, title),
  };
}

export function createSubTaskOperation(formData: FormData): SyncRequest {
  const taskId = value(formData, 'taskId');
  const title = value(formData, 'title');
  return {
    operation: 'create',
    resourceType: 'task',
    resourceId: taskId,
    endpoint: `/tasks/${encodeURIComponent(taskId)}/subtasks`,
    method: 'POST',
    body: { title },
    label: `Ajouter la sous-tâche « ${title} »`,
  };
}

export function toggleSubTaskOperation(
  taskId: string,
  subTaskId: string,
  isCompleted: boolean,
  title = '',
): SyncRequest {
  return {
    operation: 'update',
    resourceType: 'task',
    resourceId: taskId,
    endpoint: `/tasks/${encodeURIComponent(taskId)}/subtasks/${encodeURIComponent(subTaskId)}`,
    method: 'PATCH',
    body: { isCompleted },
    label: `${isCompleted ? 'Terminer' : 'Rouvrir'} la sous-tâche « ${title} »`,
  };
}

export function deleteSubTaskOperation(taskId: string, subTaskId: string, title = ''): SyncRequest {
  return {
    operation: 'delete',
    resourceType: 'task',
    resourceId: taskId,
    endpoint: `/tasks/${encodeURIComponent(taskId)}/subtasks/${encodeURIComponent(subTaskId)}`,
    method: 'DELETE',
    label: `Supprimer la sous-tâche « ${title} »`,
  };
}

/** Valeurs affichées par un formulaire, telles que `FormData` les rendrait. */
export type FormFields = Record<string, string | string[] | boolean>;

export function toFormData(fields: FormFields): FormData {
  const formData = new FormData();
  for (const [name, field] of Object.entries(fields)) {
    if (typeof field === 'boolean') {
      if (field) formData.set(name, 'on');
    } else if (Array.isArray(field)) {
      for (const item of field) formData.append(name, item);
    } else {
      formData.set(name, field);
    }
  }
  return formData;
}

const names = (tags: { name: string }[]) => tags.map((tag) => tag.name).join(', ');
const text = (input: string | number | null) => (input === null ? '' : String(input));

// Valeurs initiales des formulaires de modification : elles servent à n'envoyer
// que les champs réellement modifiés par l'utilisateur.

export const ideaFields = (idea: Idea): FormFields => ({
  id: idea.id,
  title: idea.title,
  description: text(idea.description),
  notes: text(idea.notes),
  categoryId: idea.category?.id ?? '',
  priority: idea.priority,
  status: idea.status,
  tags: names(idea.tags),
});

export const projectFields = (project: Project): FormFields => ({
  id: project.id,
  name: project.name,
  description: text(project.description),
  objective: text(project.objective),
  coverImageUrl: text(project.coverImageUrl),
  categoryId: project.category?.id ?? '',
  priority: project.priority,
  status: project.status,
  startDate: text(project.startDate).slice(0, 10),
  deadline: text(project.deadline).slice(0, 10),
  budget: text(project.budget),
  technologies: project.technologies.join(', '),
  tags: names(project.tags),
});

export const categoryFields = (category: Category): FormFields => ({
  id: category.id,
  name: category.name,
  color: category.color ?? '#64748B',
  icon: text(category.icon),
});

export const taskFields = (task: Task): FormFields => ({
  id: task.id,
  title: task.title,
  description: text(task.description),
  projectId: task.project?.id ?? '',
  priority: task.priority,
  status: task.status,
  startDate: toDateTimeLocal(task.startDate),
  dueDate: toDateTimeLocal(task.dueDate),
  estimatedMinutes: text(task.estimatedMinutes),
  actualMinutes: text(task.actualMinutes),
  tags: names(task.tags),
});

export const noteFields = (note: Note): FormFields => ({
  id: note.id,
  title: note.title,
  content: note.content,
  categoryId: note.category?.id ?? '',
  projectId: note.project?.id ?? '',
  tags: names(note.tags),
});

export const resourceFields = (resource: Resource): FormFields => ({
  id: resource.id,
  type: resource.type,
  title: resource.title,
  description: text(resource.description),
  url: text(resource.url),
  categoryId: resource.category?.id ?? '',
  projectId: resource.project?.id ?? '',
});

export const goalFields = (goal: Goal): FormFields => ({
  id: goal.id,
  title: goal.title,
  description: text(goal.description),
  categoryId: goal.category?.id ?? '',
  startDate: text(goal.startDate),
  targetDate: text(goal.targetDate),
  priority: goal.priority,
  status: goal.status,
  progress: text(goal.progress),
  projectIds: goal.projects.map((project) => project.id),
});

export const calendarEventFields = (event: CalendarEvent): FormFields => ({
  id: event.id,
  title: event.title,
  description: text(event.description),
  location: text(event.location),
  projectId: event.project?.id ?? '',
  categoryId: event.category?.id ?? '',
  startAt: toDateTimeLocal(event.startAt),
  endAt: toDateTimeLocal(event.endAt),
  allDay: event.allDay,
});

export const API_SERVICE_NAME = 'brain-api' as const;
export const AUTH_ACCESS_COOKIE = 'brain_access' as const;
export const AUTH_REFRESH_COOKIE = 'brain_refresh' as const;
// Le proxy Next.js lit ce cookie sur les pages : un chemin plus restreint l'en priverait.
export const AUTH_REFRESH_COOKIE_PATH = '/' as const;

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type IdeaStatus = 'NEW' | 'TO_STUDY' | 'PLANNED' | 'TRANSFORMED' | 'ABANDONED' | 'ARCHIVED';
export type ProjectStatus =
  | 'IDEA'
  | 'TO_PLAN'
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'ABANDONED'
  | 'ARCHIVED';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'WAITING' | 'DONE' | 'CANCELLED';
export type GoalStatus =
  'NOT_STARTED' | 'IN_PROGRESS' | 'ON_HOLD' | 'ACHIEVED' | 'ABANDONED' | 'ARCHIVED';
export type ResourceType =
  'LINK' | 'DOCUMENTATION' | 'GITHUB_REPOSITORY' | 'IMAGE' | 'PDF' | 'FILE' | 'OTHER';
export type ReminderChannel = 'IN_APP' | 'LOCAL_NOTIFICATION';
export type ReminderStatus = 'PENDING' | 'SENT' | 'DISMISSED' | 'CANCELLED';
export type ProjectView = 'cards' | 'list' | 'kanban';
export type TaskView = 'list' | 'kanban';
export type CalendarView = 'day' | 'week' | 'month';
export type CalendarItemType =
  'TASK_DUE' | 'PROJECT_START' | 'PROJECT_DEADLINE' | 'REMINDER' | 'EVENT';
export type ArchiveType = 'IDEA' | 'PROJECT' | 'NOTE' | 'RESOURCE' | 'GOAL';

export interface ApiInfo {
  name: 'BRAIN API';
  version: string;
  documentation: '/docs';
}

export interface LiveHealthResponse {
  status: 'ok';
  service: typeof API_SERVICE_NAME;
  timestamp: string;
  version: string;
}

export interface ReadyHealthResponse {
  status: 'ok' | 'error';
  service: typeof API_SERVICE_NAME;
  database: 'up' | 'down';
  timestamp: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  avatarUrl: string | null;
  locale: string;
  timezone: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresIn: number;
  user: UserProfile;
}

export interface LogoutResponse {
  success: true;
}

export interface Category {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Idea {
  id: string;
  title: string;
  description: string | null;
  notes: string | null;
  category: Category | null;
  tags: Tag[];
  priority: Priority;
  status: IdeaStatus;
  version: number;
  transformedProject: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  objective: string | null;
  coverImageUrl: string | null;
  category: Category | null;
  tags: Tag[];
  priority: Priority;
  status: ProjectStatus;
  startDate: string | null;
  deadline: string | null;
  budget: number | null;
  technologies: string[];
  originIdea: { id: string; title: string } | null;
  progress: number;
  taskTotal: number;
  taskDone: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface SubTask {
  id: string;
  title: string;
  isCompleted: boolean;
  completedAt: string | null;
  position: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  project: { id: string; name: string } | null;
  tags: Tag[];
  subTasks: SubTask[];
  priority: Priority;
  status: TaskStatus;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  estimatedMinutes: number | null;
  actualMinutes: number | null;
  position: number;
  progress: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  noteId: string | null;
  resourceId: string | null;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string | null;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: Category | null;
  project: { id: string; name: string } | null;
  tags: Tag[];
  attachments: Attachment[];
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface Resource {
  id: string;
  type: ResourceType;
  title: string;
  description: string | null;
  url: string | null;
  category: Category | null;
  project: { id: string; name: string } | null;
  attachments: Attachment[];
  metadata: Record<string, unknown> | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface Goal {
  id: string;
  title: string;
  description: string | null;
  category: Category | null;
  startDate: string | null;
  targetDate: string | null;
  priority: Priority;
  status: GoalStatus;
  progress: number;
  projects: { id: string; name: string; status: ProjectStatus }[];
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  project: { id: string; name: string } | null;
  category: Category | null;
  startAt: string;
  endAt: string | null;
  allDay: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  remindAt: string;
  channel: ReminderChannel;
  status: ReminderStatus;
  task: { id: string; title: string } | null;
  project: { id: string; name: string } | null;
  calendarEvent: { id: string; title: string } | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarItem {
  id: string;
  type: CalendarItemType;
  title: string;
  date: string;
  endDate: string | null;
  status: string | null;
  resourceType: 'task' | 'project' | 'reminder' | 'event';
  resourceId: string;
  projectId: string | null;
  categoryId: string | null;
}

export interface ArchiveResponse {
  ideas: Idea[];
  projects: Project[];
  notes: Note[];
  resources: Resource[];
  goals: Goal[];
}

export type EntityType =
  | 'CATEGORY'
  | 'IDEA'
  | 'PROJECT'
  | 'TASK'
  | 'SUBTASK'
  | 'GOAL'
  | 'NOTE'
  | 'RESOURCE'
  | 'CALENDAR_EVENT'
  | 'REMINDER'
  | 'ATTACHMENT'
  | 'TAG';
export type SearchableEntityType = 'IDEA' | 'PROJECT' | 'TASK' | 'NOTE' | 'GOAL' | 'RESOURCE';

export interface Activity {
  id: string;
  entityType: EntityType;
  entityId: string;
  action: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface DashboardStats {
  projects: { total: number; inProgress: number; completed: number; onHold: number };
  tasks: { total: number; done: number; overdue: number; today: number };
}

export interface DeadlineItem {
  id: string;
  type: 'TASK_DUE' | 'PROJECT_DEADLINE';
  title: string;
  date: string;
  resourceType: 'task' | 'project';
  resourceId: string;
  projectId: string | null;
}

export interface DashboardResponse {
  stats: DashboardStats;
  projectStatusCounts: StatusCount[];
  taskStatusCounts: StatusCount[];
  upcoming: DeadlineItem[];
  latestIdeas: {
    id: string;
    title: string;
    status: IdeaStatus;
    priority: Priority;
    createdAt: string;
  }[];
  recentActivities: Activity[];
}

export interface SearchResult {
  id: string;
  type: SearchableEntityType;
  title: string;
  excerpt: string | null;
  status: string | null;
  updatedAt: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// --- Phase 6 : synchronisation hors ligne ---

/** Ressources synchronisables (réutiliser les versions du schéma). */
export type SyncResourceType =
  | 'idea'
  | 'project'
  | 'task'
  | 'goal'
  | 'note'
  | 'resource'
  | 'category'
  | 'reminder'
  | 'calendarEvent';

/** Ensemble des opérations pouvant passer par la file d'attente hors ligne. */
export type SyncOperation =
  'create' | 'update' | 'archive' | 'restore' | 'duplicate' | 'transform' | 'delete';

/** En-tête portant l'auteur d'une modification rejouée : l'API refuse un autre compte. */
export const SYNC_USER_HEADER = 'x-sync-user';
/** `code` d'une réponse 409 : la ressource a changé depuis la version connue du client. */
export const VERSION_CONFLICT_CODE = 'VERSION_CONFLICT';
/** `code` d'une réponse 403 : la session ouverte n'est pas celle de l'auteur. */
export const SYNC_USER_MISMATCH_CODE = 'SYNC_USER_MISMATCH';

/** Modification exprimée comme un appel de l'API, envoyée tout de suite ou rejouée plus tard. */
export interface SyncRequest {
  operation: SyncOperation;
  resourceType: SyncResourceType;
  /** null pour les créations (la ressource n'existe pas encore côté serveur). */
  resourceId: string | null;
  /** Chemin relatif de l'API, ex. `/ideas/i1` ou `/ideas/i1/archive`. */
  endpoint: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body?: Record<string, unknown>;
  /** Description affichée à l'utilisateur, ex. « Modifier la note “Courses” ». */
  label: string;
}

/**
 * - `pending` : sera envoyée au prochain rejeu ;
 * - `conflict` : la ressource a changé ailleurs, l'utilisateur doit choisir ;
 * - `rejected` : refusée par l'API, un nouvel envoi à l'identique échouerait aussi.
 */
export type SyncEntryStatus = 'pending' | 'conflict' | 'rejected';

/** Entrée de la file d'attente hors ligne. */
export interface SyncOutboxEntry extends SyncRequest {
  /** Clé d'idempotence, envoyée dans `Idempotency-Key` : stable d'un essai à l'autre. */
  id: string;
  /** Compte auteur : l'entrée n'est ni montrée ni rejouée sous un autre compte. */
  userId: string;
  /** Version connue du client au moment de la modification (null = non vérifiée). */
  expectedVersion: number | null;
  /** Version actuelle du serveur, renseignée en cas de conflit. */
  serverVersion: number | null;
  status: SyncEntryStatus;
  /** Motif du conflit ou du refus. */
  message: string | null;
  createdAt: string;
}

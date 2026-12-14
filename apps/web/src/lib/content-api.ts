import 'server-only';
import type {
  ArchiveResponse,
  Category,
  CalendarEvent,
  CalendarItem,
  DashboardResponse,
  Activity,
  SearchResponse,
  Goal,
  Idea,
  Note,
  Paginated,
  Project,
  Reminder,
  Resource,
  Tag,
  Task,
} from '@brain/shared';
import { authenticatedApi, getApiError } from './auth';

type QueryValue = string | number | undefined;
type Query = Record<string, QueryValue>;

function queryString(query: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  const result = params.toString();
  return result ? `?${result}` : '';
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await getApiError(response, 'La requête API a échoué.'));
  }
  return (await response.json()) as T;
}

export async function getCategories(): Promise<Category[]> {
  return parse(await authenticatedApi('/categories'));
}

export async function getTags(): Promise<Tag[]> {
  return parse(await authenticatedApi('/tags'));
}

export async function getIdeas(query: Query): Promise<Paginated<Idea>> {
  return parse(await authenticatedApi(`/ideas${queryString(query)}`));
}

export async function getIdea(id: string): Promise<Idea | null> {
  const response = await authenticatedApi(`/ideas/${id}`);
  if (response.status === 404) return null;
  return parse<Idea>(response);
}

export async function getProjects(query: Query): Promise<Paginated<Project>> {
  return parse(await authenticatedApi(`/projects${queryString(query)}`));
}

export async function getProject(id: string): Promise<Project | null> {
  const response = await authenticatedApi(`/projects/${id}`);
  if (response.status === 404) return null;
  return parse<Project>(response);
}

export async function getTasks(query: Query): Promise<Paginated<Task>> {
  return parse(await authenticatedApi(`/tasks${queryString(query)}`));
}

export async function getTask(id: string): Promise<Task | null> {
  const response = await authenticatedApi(`/tasks/${id}`);
  if (response.status === 404) return null;
  return parse<Task>(response);
}

export async function getNotes(query: Query): Promise<Paginated<Note>> {
  return parse(await authenticatedApi(`/notes${queryString(query)}`));
}

export async function getNote(id: string): Promise<Note | null> {
  const response = await authenticatedApi(`/notes/${id}`);
  if (response.status === 404) return null;
  return parse<Note>(response);
}

export async function getResources(query: Query): Promise<Paginated<Resource>> {
  return parse(await authenticatedApi(`/resources${queryString(query)}`));
}

export async function getResource(id: string): Promise<Resource | null> {
  const response = await authenticatedApi(`/resources/${id}`);
  if (response.status === 404) return null;
  return parse<Resource>(response);
}

export async function getGoals(query: Query): Promise<Paginated<Goal>> {
  return parse(await authenticatedApi(`/goals${queryString(query)}`));
}

export async function getGoal(id: string): Promise<Goal | null> {
  const response = await authenticatedApi(`/goals/${id}`);
  if (response.status === 404) return null;
  return parse<Goal>(response);
}

export async function getCalendar(query: Query): Promise<CalendarItem[]> {
  return parse(await authenticatedApi(`/calendar${queryString(query)}`));
}

export async function getCalendarEvents(query: Query): Promise<CalendarEvent[]> {
  return parse(await authenticatedApi(`/calendar/events${queryString(query)}`));
}

export async function getCalendarEvent(id: string): Promise<CalendarEvent | null> {
  const response = await authenticatedApi(`/calendar/events/${id}`);
  if (response.status === 404) return null;
  return parse<CalendarEvent>(response);
}

export async function getReminders(query: Query): Promise<Paginated<Reminder>> {
  return parse(await authenticatedApi(`/reminders${queryString(query)}`));
}

export async function getArchives(query: Query): Promise<ArchiveResponse> {
  return parse(await authenticatedApi(`/archives${queryString(query)}`));
}

export async function getDashboard(): Promise<DashboardResponse> {
  return parse(await authenticatedApi('/dashboard'));
}

export async function getSearch(query: Query): Promise<SearchResponse> {
  return parse(await authenticatedApi(`/search${queryString(query)}`));
}

export async function getActivities(query: Query): Promise<Activity[]> {
  return parse(await authenticatedApi(`/activities${queryString(query)}`));
}

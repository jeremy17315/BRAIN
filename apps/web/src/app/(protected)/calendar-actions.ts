'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { CalendarEvent, Reminder } from '@brain/shared';
import { authenticatedApi, getApiError } from '@/lib/auth';
import type { ActionState } from '@/lib/form-state';

function value(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim();
}

function iso(input: string): string | undefined {
  return input ? new Date(input).toISOString() : undefined;
}

export async function saveCalendarEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = value(formData, 'id');
  let event: CalendarEvent;
  try {
    const response = await authenticatedApi(id ? `/calendar/events/${id}` : '/calendar/events', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify({
        title: value(formData, 'title'),
        description: value(formData, 'description'),
        location: value(formData, 'location'),
        projectId: value(formData, 'projectId') || (id ? null : undefined),
        categoryId: value(formData, 'categoryId') || (id ? null : undefined),
        startAt: iso(value(formData, 'startAt')),
        endAt: iso(value(formData, 'endAt')) ?? (id ? null : undefined),
        allDay: formData.get('allDay') === 'on',
      }),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, "L'événement n'a pas pu être enregistré."),
      };
    }
    event = (await response.json()) as CalendarEvent;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/calendar');
  revalidatePath(`/calendar/events/${event.id}`);
  if (!id) redirect(`/calendar/events/${event.id}`);
  return { status: 'success', message: 'Événement enregistré.' };
}

export async function deleteCalendarEventAction(id: string): Promise<void> {
  const response = await authenticatedApi(`/calendar/events/${id}`, { method: 'DELETE' });
  if (!response.ok)
    throw new Error(await getApiError(response, "L'événement n'a pas pu être supprimé."));
  revalidatePath('/calendar');
  redirect('/calendar');
}

export async function saveReminderAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const targetType = value(formData, 'targetType');
  const targetId = value(formData, 'targetId');
  let reminder: Reminder;
  try {
    const response = await authenticatedApi('/reminders', {
      method: 'POST',
      body: JSON.stringify({
        title: value(formData, 'title'),
        remindAt: iso(value(formData, 'remindAt')),
        channel: value(formData, 'channel') || undefined,
        [targetType]: targetId,
      }),
    });
    if (!response.ok) {
      return {
        status: 'error',
        message: await getApiError(response, "Le rappel n'a pas pu être créé."),
      };
    }
    reminder = (await response.json()) as Reminder;
  } catch {
    return { status: 'error', message: 'API indisponible. Réessayez.' };
  }
  revalidatePath('/reminders');
  revalidatePath('/calendar');
  return {
    status: 'success',
    message: `Rappel créé pour le ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(reminder.remindAt))}.`,
  };
}

export async function deleteReminderAction(id: string): Promise<void> {
  const response = await authenticatedApi(`/reminders/${id}`, { method: 'DELETE' });
  if (!response.ok)
    throw new Error(await getApiError(response, 'Le rappel n’a pas pu être annulé.'));
  revalidatePath('/reminders');
  revalidatePath('/calendar');
}

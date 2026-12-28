'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { CalendarEvent, Reminder } from '@brain/shared';
import type { ActionState } from '@/lib/form-state';
import {
  createReminderOperation,
  lifecycleOperation,
  saveCalendarEventOperation,
} from '@/lib/operations';
import { sendOperation } from '@/lib/send-operation';

export async function saveCalendarEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const request = saveCalendarEventOperation(formData);
  const result = await sendOperation<CalendarEvent>(
    request,
    formData,
    "L'événement n'a pas pu être enregistré.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/calendar');
  revalidatePath(`/calendar/events/${result.data.id}`);
  if (request.operation === 'create') redirect(`/calendar/events/${result.data.id}`);
  return { status: 'success', message: 'Événement enregistré.' };
}

export async function deleteCalendarEventAction(
  id: string,
  formData?: FormData,
): Promise<ActionState> {
  const result = await sendOperation(
    lifecycleOperation('calendarEvent', id, 'delete'),
    formData,
    "L'événement n'a pas pu être supprimé.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/calendar');
  redirect('/calendar');
}

export async function saveReminderAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const result = await sendOperation<Reminder>(
    createReminderOperation(formData),
    formData,
    "Le rappel n'a pas pu être créé.",
  );
  if (!result.ok) return result.state;
  revalidatePath('/reminders');
  revalidatePath('/calendar');
  return {
    status: 'success',
    message: `Rappel créé pour le ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(result.data.remindAt))}.`,
  };
}

export async function deleteReminderAction(id: string, formData?: FormData): Promise<ActionState> {
  const result = await sendOperation(
    lifecycleOperation('reminder', id, 'delete'),
    formData,
    'Le rappel n’a pas pu être annulé.',
  );
  if (!result.ok) return result.state;
  revalidatePath('/reminders');
  revalidatePath('/calendar');
  return { status: 'success' };
}

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '@brain/shared';
import {
  createReminderOperation,
  lifecycleOperation,
  saveTaskOperation,
  taskFields,
  toFormData,
} from './operations';
import { changedFields } from './sync/changes';

const task: Task = {
  id: 't1',
  title: 'Tâche',
  description: null,
  project: null,
  tags: [
    {
      id: 'tag',
      name: 'maison',
      color: null,
      createdAt: '2026-06-01T10:00:00.000Z',
      updatedAt: '2026-06-01T10:00:00.000Z',
    },
  ],
  subTasks: [],
  priority: 'HIGH',
  status: 'TODO',
  startDate: null,
  dueDate: '2026-07-01T10:00:00.000Z',
  completedAt: null,
  estimatedMinutes: 15,
  actualMinutes: null,
  position: 0,
  progress: 0,
  version: 3,
  createdAt: '2026-06-01T10:00:00.000Z',
  updatedAt: '2026-06-01T10:00:00.000Z',
};

describe('opérations', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('crée sans envoyer les champs vides, et les efface en modification', () => {
    const creation = saveTaskOperation(toFormData({ title: ' Courses ', projectId: '' }));
    expect(creation).toMatchObject({
      method: 'POST',
      endpoint: '/tasks',
      resourceId: null,
      label: 'Créer la tâche « Courses »',
    });
    expect(creation.body).toMatchObject({ title: 'Courses', projectId: undefined });

    const update = saveTaskOperation(toFormData({ id: 't1', title: 'Courses', dueDate: '' }));
    expect(update).toMatchObject({ method: 'PATCH', endpoint: '/tasks/t1', resourceId: 't1' });
    expect(update.body).toMatchObject({ projectId: null, dueDate: null });
  });

  it('lit les heures en UTC quel que soit le fuseau de l’appareil', () => {
    vi.stubEnv('TZ', 'America/New_York');
    const { body } = createReminderOperation(
      toFormData({
        title: 'R',
        remindAt: '2026-07-01T10:00',
        targetType: 'taskId',
        targetId: 't1',
      }),
    );
    expect(body).toMatchObject({ remindAt: '2026-07-01T10:00:00.000Z', taskId: 't1' });
  });

  it('ne voit aucun changement dans un formulaire non modifié', () => {
    const initial = saveTaskOperation(toFormData(taskFields(task))).body!;
    const edited = saveTaskOperation(toFormData({ ...taskFields(task), status: 'DONE' })).body!;
    expect(changedFields(initial, initial)).toEqual({});
    expect(changedFields(initial, edited)).toEqual({ status: 'DONE' });
  });

  it('neutralise un identifiant qui viserait un autre chemin', () => {
    expect(lifecycleOperation('note', '../auth', 'delete').endpoint).toBe('/notes/..%2Fauth');
  });
});

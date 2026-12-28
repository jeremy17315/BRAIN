import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { TagsService } from '../tags/tags.service.js';
import { TasksService } from './tasks.service.js';

const now = new Date('2026-12-12T12:00:00.000Z');
const task = {
  id: '33333333-3333-4333-8333-333333333333',
  userId: 'owner-id',
  projectId: null,
  title: 'Tâche réelle',
  description: null,
  priority: 'MEDIUM',
  status: 'IN_PROGRESS',
  startDate: null,
  dueDate: null,
  completedAt: null,
  estimatedMinutes: null,
  actualMinutes: null,
  position: 0,
  version: 1,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  project: null,
  tags: [],
  subTasks: [],
};

describe('TasksService', () => {
  const prisma = {
    task: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    subTask: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    taskTag: { createMany: vi.fn(), deleteMany: vi.fn() },
    $transaction: vi.fn(),
  };
  const projects = { assertOwned: vi.fn() };
  const tags = { resolve: vi.fn() };
  let service: TasksService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (callback) =>
      callback(prisma),
    );
    service = new TasksService(
      prisma as unknown as PrismaService,
      projects as unknown as ProjectsService,
      tags as unknown as TagsService,
    );
  });

  it('calcule la progression depuis les sous-tâches réelles', async () => {
    prisma.task.findFirst.mockResolvedValue({
      ...task,
      subTasks: [
        {
          id: 'sub-1',
          title: 'A',
          isCompleted: true,
          completedAt: now,
          position: 0,
          version: 1,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'sub-2',
          title: 'B',
          isCompleted: false,
          completedAt: null,
          position: 1,
          version: 1,
          createdAt: now,
          updatedAt: now,
        },
      ],
    });

    const result = await service.findOne('owner-id', task.id);

    expect(result.progress).toBe(50);
    expect(result.subTasks).toHaveLength(2);
  });

  it('renseigne completedAt au passage à DONE', async () => {
    prisma.task.findFirst.mockResolvedValue(task);
    prisma.task.update.mockResolvedValue({
      ...task,
      status: 'DONE',
      completedAt: now,
    });

    await service.update('owner-id', task.id, { status: 'DONE' });

    expect(prisma.task.update).toHaveBeenCalledWith({
      where: { id: task.id },
      data: expect.objectContaining({
        completedAt: expect.any(Date),
        version: { increment: 1 },
      }),
    });
  });

  it('accepte une échéance modifiée sans heure', async () => {
    prisma.task.findFirst.mockResolvedValue(task);

    await service.update('owner-id', task.id, { dueDate: '2027-01-15' });

    expect(prisma.task.update.mock.calls[0]?.[0].data.dueDate).toEqual(
      new Date('2027-01-15T00:00:00.000Z'),
    );
  });

  it('ne revérifie pas un projet déjà associé', async () => {
    const linked = { ...task, projectId: 'project-supprime' };
    prisma.task.findFirst.mockResolvedValue(linked);
    prisma.task.update.mockResolvedValue(linked);

    await service.update('owner-id', task.id, {
      title: 'Nouveau titre',
      projectId: 'project-supprime',
    });
    expect(projects.assertOwned).not.toHaveBeenCalled();

    await service.update('owner-id', task.id, { projectId: 'project-2' });
    expect(projects.assertOwned).toHaveBeenCalledWith('owner-id', 'project-2');
  });

  it('refuse une sous-tâche sur une tâche inaccessible', async () => {
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(
      service.createSubTask('owner-id', task.id, { title: 'Sous-tâche' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.subTask.create).not.toHaveBeenCalled();
  });

  it('marque une sous-tâche terminée avec sa date', async () => {
    prisma.task.findFirst.mockResolvedValue(task);
    prisma.subTask.findFirst.mockResolvedValue({
      id: 'sub-1',
      taskId: task.id,
      userId: 'owner-id',
    });
    prisma.subTask.update.mockResolvedValue({
      id: 'sub-1',
      title: 'A',
      isCompleted: true,
      completedAt: now,
      position: 0,
      version: 2,
      createdAt: now,
      updatedAt: now,
    });

    const result = await service.updateSubTask('owner-id', task.id, 'sub-1', {
      isCompleted: true,
    });

    expect(result.isCompleted).toBe(true);
    expect(result.completedAt).toBe(now.toISOString());
  });
});

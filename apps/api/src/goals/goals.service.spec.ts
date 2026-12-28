import { BadRequestException } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { GoalsService } from './goals.service.js';

describe('GoalsService', () => {
  const prisma = {
    goal: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    goalProject: { createMany: vi.fn(), deleteMany: vi.fn() },
    $transaction: vi.fn(),
  };
  const categories = { assertOwned: vi.fn() };
  const projects = { assertManyOwned: vi.fn() };
  let service: GoalsService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (callback) =>
      callback(prisma),
    );
    prisma.goal.create.mockResolvedValue({ id: 'goal-id' });
    service = new GoalsService(
      prisma as unknown as PrismaService,
      categories as unknown as CategoriesService,
      projects as unknown as ProjectsService,
    );
  });

  it('vérifie les projets associés avant de créer les relations', async () => {
    prisma.goal.findFirst.mockResolvedValue({
      id: 'goal-id',
      title: 'Objectif',
      description: null,
      category: null,
      startDate: null,
      targetDate: null,
      priority: 'MEDIUM',
      status: 'NOT_STARTED',
      progress: 0,
      projects: [],
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      archivedAt: null,
    });

    await service.create('owner-id', {
      title: 'Objectif',
      projectIds: ['project-1', 'project-1'],
    });

    expect(projects.assertManyOwned).toHaveBeenCalledWith('owner-id', [
      'project-1',
      'project-1',
    ]);
    expect(prisma.goalProject.createMany).toHaveBeenCalledWith({
      data: [{ goalId: 'goal-id', projectId: 'project-1' }],
    });
  });

  it('convertit la date cible modifiée', async () => {
    prisma.goal.findFirst.mockResolvedValue({
      id: 'goal-id',
      title: 'Objectif',
      category: null,
      startDate: null,
      targetDate: null,
      status: 'NOT_STARTED',
      projects: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      archivedAt: null,
    });

    await service.update('owner-id', 'goal-id', { targetDate: '2027-01-15' });

    expect(prisma.goal.update.mock.calls[0]?.[0].data.targetDate).toEqual(
      new Date('2027-01-15T00:00:00.000Z'),
    );
  });

  it('ne revérifie que les projets nouvellement associés', async () => {
    prisma.goal.findFirst.mockResolvedValue({
      id: 'goal-id',
      title: 'Objectif',
      category: null,
      startDate: null,
      targetDate: null,
      status: 'NOT_STARTED',
      projects: [{ projectId: 'project-supprime' }],
      createdAt: new Date(),
      updatedAt: new Date(),
      archivedAt: null,
    });

    await service.update('owner-id', 'goal-id', {
      projectIds: ['project-supprime', 'project-2'],
    });

    expect(projects.assertManyOwned).toHaveBeenCalledWith('owner-id', [
      'project-2',
    ]);
  });

  it('refuse de changer le statut d’un objectif archivé sans restauration', async () => {
    prisma.goal.findFirst.mockResolvedValue({
      id: 'goal-id',
      status: 'ARCHIVED',
    });

    await expect(
      service.update('owner-id', 'goal-id', { status: 'IN_PROGRESS' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

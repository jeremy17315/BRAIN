import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Project } from '@brain/shared';
import { CategoriesService } from '../categories/categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { TagsService } from '../tags/tags.service.js';
import { IdeasService } from './ideas.service.js';

const now = new Date('2026-12-12T12:00:00.000Z');
const idea = {
  id: '11111111-1111-4111-8111-111111111111',
  userId: 'owner-id',
  categoryId: 'category-id',
  title: 'Idée originale',
  description: 'Description',
  notes: null,
  priority: 'HIGH',
  status: 'PLANNED',
  statusBeforeArchive: null,
  version: 1,
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  deletedAt: null,
  category: null,
  tags: [],
  transformedProject: null,
};

describe('IdeasService', () => {
  const prisma = {
    idea: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    project: { create: vi.fn() },
    ideaTag: { createMany: vi.fn(), deleteMany: vi.fn() },
    projectTag: { createMany: vi.fn() },
    $transaction: vi.fn(),
  };
  const categories = { assertOwned: vi.fn() };
  const tags = { resolve: vi.fn() };
  const projects = { findOne: vi.fn() };
  let service: IdeasService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (callback) =>
      callback(prisma),
    );
    projects.findOne.mockResolvedValue({
      id: 'project-id',
      name: 'Projet transformé',
    } as Project);
    service = new IdeasService(
      prisma as unknown as PrismaService,
      categories as unknown as CategoriesService,
      tags as unknown as TagsService,
      projects as unknown as ProjectsService,
    );
  });

  it('refuse la lecture d’une idée sans propriétaire correspondant', async () => {
    prisma.idea.findFirst.mockResolvedValue(null);

    await expect(service.findOne('other-user', idea.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.idea.findFirst).toHaveBeenCalledWith({
      where: { id: idea.id, userId: 'other-user', deletedAt: null },
      include: expect.any(Object),
    });
  });

  it('transforme une idée dans une transaction en conservant lien et tags', async () => {
    prisma.idea.findFirst.mockResolvedValue({
      ...idea,
      status: 'NEW',
      tags: [{ tagId: 'tag-1' }, { tagId: 'tag-2' }],
    });
    prisma.project.create.mockResolvedValue({ id: 'project-id' });
    prisma.idea.updateMany.mockResolvedValue({ count: 1 });

    await service.transform('owner-id', idea.id, { name: 'Projet transformé' });

    expect(prisma.project.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'owner-id',
        originIdeaId: idea.id,
        name: 'Projet transformé',
        priority: 'HIGH',
        status: 'TO_PLAN',
      }),
    });
    expect(prisma.projectTag.createMany).toHaveBeenCalledWith({
      data: [
        { projectId: 'project-id', tagId: 'tag-1' },
        { projectId: 'project-id', tagId: 'tag-2' },
      ],
    });
    expect(prisma.idea.updateMany).toHaveBeenCalledWith({
      where: {
        id: idea.id,
        userId: 'owner-id',
        status: { not: 'TRANSFORMED' },
        transformedProject: null,
      },
      data: { status: 'TRANSFORMED', version: { increment: 1 } },
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('refuse une seconde transformation', async () => {
    prisma.idea.findFirst.mockResolvedValue({
      ...idea,
      status: 'TRANSFORMED',
      transformedProject: { id: 'project-id' },
    });

    await expect(
      service.transform('owner-id', idea.id, {}),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('bloque une transformation concurrente avant la création du projet', async () => {
    prisma.idea.findFirst.mockResolvedValue({ ...idea, status: 'NEW' });
    prisma.idea.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.transform('owner-id', idea.id, {}),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.project.create).not.toHaveBeenCalled();
  });

  it('conserve le statut antérieur lors de l’archivage', async () => {
    prisma.idea.findFirst.mockResolvedValue({ ...idea });
    prisma.idea.update.mockResolvedValue({ ...idea, status: 'ARCHIVED' });

    await service.archive('owner-id', idea.id);

    expect(prisma.idea.update).toHaveBeenCalledWith({
      where: { id: idea.id },
      data: expect.objectContaining({
        statusBeforeArchive: 'PLANNED',
        status: 'ARCHIVED',
      }),
    });
  });
});

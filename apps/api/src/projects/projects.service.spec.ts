import { CategoriesService } from '../categories/categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TagsService } from '../tags/tags.service.js';
import { ProjectsService } from './projects.service.js';

const now = new Date('2026-12-12T12:00:00.000Z');
const project = {
  id: '22222222-2222-4222-8222-222222222222',
  userId: 'owner-id',
  originIdeaId: null,
  categoryId: null,
  name: 'Projet réel',
  description: null,
  objective: null,
  coverImageUrl: null,
  priority: 'MEDIUM',
  status: 'IN_PROGRESS',
  statusBeforeArchive: null,
  startDate: null,
  deadline: null,
  budget: null,
  technologies: [],
  version: 1,
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  deletedAt: null,
  category: null,
  tags: [],
  originIdea: null,
};

describe('ProjectsService', () => {
  const prisma = {
    project: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    projectTag: { createMany: vi.fn(), deleteMany: vi.fn() },
    task: { groupBy: vi.fn() },
    $transaction: vi.fn(),
  };
  const categories = { assertOwned: vi.fn() };
  const tags = { resolve: vi.fn() };
  let service: ProjectsService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (callback) =>
      callback(prisma),
    );
    prisma.task.groupBy.mockResolvedValue([]);
    service = new ProjectsService(
      prisma as unknown as PrismaService,
      categories as unknown as CategoriesService,
      tags as unknown as TagsService,
    );
  });

  it('calcule la progression avec les tâches réelles et ignore les annulées', async () => {
    prisma.project.findFirst.mockResolvedValue(project);
    prisma.task.groupBy.mockResolvedValue([
      { projectId: project.id, status: 'DONE', _count: { _all: 2 } },
      { projectId: project.id, status: 'IN_PROGRESS', _count: { _all: 1 } },
      { projectId: project.id, status: 'CANCELLED', _count: { _all: 4 } },
    ]);

    const result = await service.findOne('owner-id', project.id);

    expect(result.taskDone).toBe(2);
    expect(result.taskTotal).toBe(3);
    expect(result.progress).toBe(67);
    expect(prisma.task.groupBy).toHaveBeenCalledWith({
      by: ['projectId', 'status'],
      where: {
        userId: 'owner-id',
        projectId: { in: [project.id] },
        deletedAt: null,
      },
      _count: { _all: true },
    });
  });

  it('retourne une progression nulle sans tâche', async () => {
    prisma.project.findFirst.mockResolvedValue(project);

    const result = await service.findOne('owner-id', project.id);

    expect(result.progress).toBe(0);
    expect(result.taskTotal).toBe(0);
  });

  it('convertit les dates modifiées, efface les nulles et ignore les absentes', async () => {
    prisma.project.findFirst.mockResolvedValue(project);

    await service.update('owner-id', project.id, { deadline: '2027-01-15' });
    await service.update('owner-id', project.id, { deadline: null });

    const [changed, cleared] = prisma.project.update.mock.calls.map(
      ([args]) => args.data,
    );
    expect(changed.deadline).toEqual(new Date('2027-01-15T00:00:00.000Z'));
    expect(changed.startDate).toBeUndefined();
    expect(cleared.deadline).toBeNull();
  });

  it('duplique les informations et tags sans détourner l’idée d’origine', async () => {
    prisma.project.findFirst
      .mockResolvedValueOnce({ ...project, tags: [{ tagId: 'tag-1' }] })
      .mockResolvedValueOnce({ ...project, id: 'copy-id', tags: [] });
    prisma.project.create.mockResolvedValue({ id: 'copy-id' });

    await service.duplicate('owner-id', project.id);

    expect(prisma.project.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'owner-id',
        name: 'Projet réel (copie)',
        status: 'TO_PLAN',
      }),
    });
    expect(prisma.project.create.mock.calls[0]?.[0].data).not.toHaveProperty(
      'originIdeaId',
    );
    expect(prisma.projectTag.createMany).toHaveBeenCalledWith({
      data: [{ projectId: 'copy-id', tagId: 'tag-1' }],
    });
  });
});

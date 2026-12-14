import { PrismaService } from '../prisma/prisma.service.js';
import { SearchService } from './search.service.js';

describe('SearchService', () => {
  const prisma = {
    idea: { findMany: vi.fn() },
    project: { findMany: vi.fn() },
    task: { findMany: vi.fn() },
    note: { findMany: vi.fn() },
    goal: { findMany: vi.fn() },
    resource: { findMany: vi.fn() },
  };
  let service: SearchService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SearchService(prisma as unknown as PrismaService);
  });

  it('recherche uniquement dans le type demandé et chez le propriétaire', async () => {
    const now = new Date('2026-12-12T12:00:00.000Z');
    prisma.idea.findMany.mockResolvedValue([
      {
        id: 'idea-id',
        title: 'BRAIN',
        description: null,
        notes: null,
        status: 'NEW',
        updatedAt: now,
      },
    ]);

    const result = await service.search('owner-id', {
      q: 'brain',
      types: 'IDEA',
      limit: 5,
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0]).toMatchObject({
      id: 'idea-id',
      type: 'IDEA',
      title: 'BRAIN',
    });
    expect(prisma.project.findMany).not.toHaveBeenCalled();
    expect(prisma.idea.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: 'owner-id' }),
      }),
    );
  });
});

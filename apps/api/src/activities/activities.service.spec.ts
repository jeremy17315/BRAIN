import { PrismaService } from '../prisma/prisma.service.js';
import { ActivitiesService } from './activities.service.js';

describe('ActivitiesService', () => {
  const prisma = { activity: { create: vi.fn(), findMany: vi.fn() } };
  let service: ActivitiesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ActivitiesService(prisma as unknown as PrismaService);
  });

  it('enregistre une activité avec son propriétaire et ses métadonnées', async () => {
    await service.record('owner-id', 'IDEA', 'idea-id', 'idea.created', {
      title: 'Idée',
    });

    expect(prisma.activity.create).toHaveBeenCalledWith({
      data: {
        userId: 'owner-id',
        entityType: 'IDEA',
        entityId: 'idea-id',
        action: 'idea.created',
        metadata: { title: 'Idée' },
      },
    });
  });

  it('retourne les activités récentes de l’utilisateur', async () => {
    const now = new Date('2026-12-12T12:00:00.000Z');
    prisma.activity.findMany.mockResolvedValue([
      {
        id: 'activity-id',
        entityType: 'IDEA',
        entityId: 'idea-id',
        action: 'idea.created',
        metadata: null,
        createdAt: now,
      },
    ]);

    const result = await service.findRecent('owner-id', 5);

    expect(result).toHaveLength(1);
    expect(result[0]?.createdAt).toBe(now.toISOString());
    expect(prisma.activity.findMany).toHaveBeenCalledWith({
      where: { userId: 'owner-id' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
  });
});

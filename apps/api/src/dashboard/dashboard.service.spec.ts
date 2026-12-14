import { ActivitiesService } from '../activities/activities.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  const prisma = {
    project: { groupBy: vi.fn(), findMany: vi.fn() },
    task: { groupBy: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    idea: { findMany: vi.fn() },
  };
  const activities = { findRecent: vi.fn() };
  let service: DashboardService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.project.groupBy.mockResolvedValue([
      { status: 'IN_PROGRESS', _count: { _all: 2 } },
      { status: 'COMPLETED', _count: { _all: 1 } },
      { status: 'ON_HOLD', _count: { _all: 1 } },
      { status: 'PLANNED', _count: { _all: 3 } },
    ]);
    prisma.task.groupBy.mockResolvedValue([
      { status: 'DONE', _count: { _all: 4 } },
      { status: 'TODO', _count: { _all: 2 } },
      { status: 'IN_PROGRESS', _count: { _all: 1 } },
      { status: 'CANCELLED', _count: { _all: 5 } },
    ]);
    prisma.task.count.mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    prisma.task.findMany.mockResolvedValue([]);
    prisma.project.findMany.mockResolvedValue([]);
    prisma.idea.findMany.mockResolvedValue([]);
    activities.findRecent.mockResolvedValue([]);
    service = new DashboardService(
      prisma as unknown as PrismaService,
      activities as unknown as ActivitiesService,
    );
  });

  it('calcule les compteurs depuis les groupes SQL sans les annulés', async () => {
    const result = await service.getDashboard('owner-id');

    expect(result.stats.projects).toEqual({
      total: 7,
      inProgress: 2,
      completed: 1,
      onHold: 1,
    });
    expect(result.stats.tasks).toEqual({
      total: 7,
      done: 4,
      overdue: 2,
      today: 1,
    });
    expect(result.projectStatusCounts).toHaveLength(4);
    expect(result.taskStatusCounts).toHaveLength(4);
    expect(result.upcoming).toEqual([]);
  });
});

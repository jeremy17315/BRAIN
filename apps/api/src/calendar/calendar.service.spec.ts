import { CategoriesService } from '../categories/categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { CalendarService } from './calendar.service.js';

describe('CalendarService', () => {
  const prisma = {
    task: { findMany: vi.fn() },
    project: { findMany: vi.fn() },
    reminder: { findMany: vi.fn() },
    calendarEvent: { findMany: vi.fn() },
    $transaction: vi.fn(),
  };
  let service: CalendarService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new CalendarService(
      prisma as unknown as PrismaService,
      {} as CategoriesService,
      {} as ProjectsService,
    );
  });

  it('agrège et trie les échéances réelles', async () => {
    const taskDate = new Date('2026-12-13T10:00:00Z');
    const projectDate = new Date('2026-12-12T09:00:00Z');
    prisma.task.findMany.mockResolvedValue([
      {
        id: 'task-id',
        title: 'Tâche',
        dueDate: taskDate,
        status: 'TODO',
        projectId: null,
        project: null,
      },
    ]);
    prisma.project.findMany.mockResolvedValue([
      {
        id: 'project-id',
        name: 'Projet',
        startDate: projectDate,
        deadline: null,
        status: 'PLANNED',
        categoryId: null,
      },
    ]);
    prisma.reminder.findMany.mockResolvedValue([]);
    prisma.calendarEvent.findMany.mockResolvedValue([]);
    prisma.$transaction.mockResolvedValue([
      await prisma.task.findMany(),
      await prisma.project.findMany(),
      [],
      [],
    ]);

    const items = await service.getCalendar('owner-id', {
      from: '2026-12-12',
      to: '2026-12-14',
    });

    expect(items.map((item) => item.type)).toEqual([
      'PROJECT_START',
      'TASK_DUE',
    ]);
    expect(items[0]?.resourceId).toBe('project-id');
    expect(items[1]?.resourceId).toBe('task-id');
  });
});

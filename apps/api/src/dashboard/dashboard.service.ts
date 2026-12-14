import { Injectable } from '@nestjs/common';
import type { DashboardResponse, DeadlineItem } from '@brain/shared';
import { ActivitiesService } from '../activities/activities.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activities: ActivitiesService,
  ) {}

  async getDashboard(userId: string): Promise<DashboardResponse> {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setUTCHours(0, 0, 0, 0);
    const endToday = new Date(startToday);
    endToday.setUTCDate(endToday.getUTCDate() + 1);
    const next30Days = new Date(now);
    next30Days.setUTCDate(next30Days.getUTCDate() + 30);
    const next60Days = new Date(now);
    next60Days.setUTCDate(next60Days.getUTCDate() + 60);

    const [
      projectGroups,
      taskGroups,
      overdue,
      today,
      upcomingTasks,
      upcomingProjects,
      latestIdeas,
      recentActivities,
    ] = await Promise.all([
      this.prisma.project.groupBy({
        by: ['status'],
        where: { userId, deletedAt: null, status: { not: 'ARCHIVED' } },
        _count: { _all: true },
      }),
      this.prisma.task.groupBy({
        by: ['status'],
        where: { userId, deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.task.count({
        where: {
          userId,
          deletedAt: null,
          dueDate: { lt: now },
          status: { notIn: ['DONE', 'CANCELLED'] },
        },
      }),
      this.prisma.task.count({
        where: {
          userId,
          deletedAt: null,
          dueDate: { gte: startToday, lt: endToday },
          status: { notIn: ['DONE', 'CANCELLED'] },
        },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          deletedAt: null,
          dueDate: { gte: now, lte: next30Days },
          status: { notIn: ['DONE', 'CANCELLED'] },
        },
        include: { project: { select: { id: true, name: true } } },
        orderBy: { dueDate: 'asc' },
        take: 5,
      }),
      this.prisma.project.findMany({
        where: {
          userId,
          deletedAt: null,
          deadline: { gte: startToday, lte: next60Days },
          status: { notIn: ['ARCHIVED', 'ABANDONED', 'COMPLETED'] },
        },
        orderBy: { deadline: 'asc' },
        take: 5,
      }),
      this.prisma.idea.findMany({
        where: { userId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.activities.findRecent(userId, 8),
    ]);

    const projectTotal = projectGroups.reduce(
      (sum, group) => sum + group._count._all,
      0,
    );
    const taskTotal = taskGroups
      .filter((group) => group.status !== 'CANCELLED')
      .reduce((sum, group) => sum + group._count._all, 0);
    const done =
      taskGroups.find((group) => group.status === 'DONE')?._count._all ?? 0;
    const upcoming: DeadlineItem[] = [
      ...upcomingTasks.map((task) => ({
        id: `task-due:${task.id}`,
        type: 'TASK_DUE' as const,
        title: task.title,
        date: task.dueDate?.toISOString() as string,
        resourceType: 'task' as const,
        resourceId: task.id,
        projectId: task.projectId,
      })),
      ...upcomingProjects.map((project) => ({
        id: `project-deadline:${project.id}`,
        type: 'PROJECT_DEADLINE' as const,
        title: project.name,
        date: project.deadline?.toISOString() as string,
        resourceType: 'project' as const,
        resourceId: project.id,
        projectId: project.id,
      })),
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);

    return {
      stats: {
        projects: {
          total: projectTotal,
          inProgress:
            projectGroups.find((group) => group.status === 'IN_PROGRESS')
              ?._count._all ?? 0,
          completed:
            projectGroups.find((group) => group.status === 'COMPLETED')?._count
              ._all ?? 0,
          onHold:
            projectGroups.find((group) => group.status === 'ON_HOLD')?._count
              ._all ?? 0,
        },
        tasks: { total: taskTotal, done, overdue, today },
      },
      projectStatusCounts: projectGroups.map((group) => ({
        status: group.status,
        count: group._count._all,
      })),
      taskStatusCounts: taskGroups.map((group) => ({
        status: group.status,
        count: group._count._all,
      })),
      upcoming,
      latestIdeas: latestIdeas.map((idea) => ({
        id: idea.id,
        title: idea.title,
        status: idea.status,
        priority: idea.priority,
        createdAt: idea.createdAt.toISOString(),
      })),
      recentActivities,
    };
  }
}

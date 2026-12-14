import type { Task } from '@brain/shared';
import type { Prisma } from '@prisma/client';
import { mapTag } from '../common/mappers.js';

export const taskInclude = {
  project: { select: { id: true, name: true } },
  tags: { include: { tag: true } },
  subTasks: { orderBy: { position: 'asc' } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{
  include: typeof taskInclude;
}>;

export function mapTask(task: TaskWithRelations): Task {
  const total = task.subTasks.length;
  const done = task.subTasks.filter((subTask) => subTask.isCompleted).length;
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    project: task.project,
    tags: task.tags
      .filter((relation) => !relation.tag.deletedAt)
      .map((relation) => mapTag(relation.tag)),
    subTasks: task.subTasks.map((subTask) => ({
      id: subTask.id,
      title: subTask.title,
      isCompleted: subTask.isCompleted,
      completedAt: subTask.completedAt?.toISOString() ?? null,
      position: subTask.position,
      version: subTask.version,
      createdAt: subTask.createdAt.toISOString(),
      updatedAt: subTask.updatedAt.toISOString(),
    })),
    priority: task.priority,
    status: task.status,
    startDate: task.startDate?.toISOString() ?? null,
    dueDate: task.dueDate?.toISOString() ?? null,
    completedAt: task.completedAt?.toISOString() ?? null,
    estimatedMinutes: task.estimatedMinutes,
    actualMinutes: task.actualMinutes,
    position: task.position,
    progress:
      total > 0
        ? Math.round((done / total) * 100)
        : task.status === 'DONE'
          ? 100
          : 0,
    version: task.version,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

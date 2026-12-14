import type { Goal } from '@brain/shared';
import type { Prisma } from '@prisma/client';
import { mapCategory } from '../common/mappers.js';

export const goalInclude = {
  category: true,
  projects: {
    include: { project: { select: { id: true, name: true, status: true } } },
  },
} satisfies Prisma.GoalInclude;

export type GoalWithRelations = Prisma.GoalGetPayload<{
  include: typeof goalInclude;
}>;

export function mapGoal(goal: GoalWithRelations): Goal {
  return {
    id: goal.id,
    title: goal.title,
    description: goal.description,
    category: mapCategory(goal.category),
    startDate: goal.startDate?.toISOString().slice(0, 10) ?? null,
    targetDate: goal.targetDate?.toISOString().slice(0, 10) ?? null,
    priority: goal.priority,
    status: goal.status,
    progress: goal.progress,
    projects: goal.projects.map((relation) => relation.project),
    version: goal.version,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
    archivedAt: goal.archivedAt?.toISOString() ?? null,
  };
}

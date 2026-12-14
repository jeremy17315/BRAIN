import type { Project } from '@brain/shared';
import type { Prisma } from '@prisma/client';

export const projectInclude = {
  category: true,
  tags: { include: { tag: true } },
  originIdea: { select: { id: true, title: true } },
} satisfies Prisma.ProjectInclude;

export type ProjectWithRelations = Prisma.ProjectGetPayload<{
  include: typeof projectInclude;
}>;

export function mapProject(
  project: ProjectWithRelations,
  counts: { total: number; done: number },
): Project {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    objective: project.objective,
    coverImageUrl: project.coverImageUrl,
    category: project.category
      ? {
          id: project.category.id,
          name: project.category.name,
          color: project.category.color,
          icon: project.category.icon,
          createdAt: project.category.createdAt.toISOString(),
          updatedAt: project.category.updatedAt.toISOString(),
        }
      : null,
    tags: project.tags
      .filter((relation) => !relation.tag.deletedAt)
      .map((relation) => ({
        id: relation.tag.id,
        name: relation.tag.name,
        color: relation.tag.color,
        createdAt: relation.tag.createdAt.toISOString(),
        updatedAt: relation.tag.updatedAt.toISOString(),
      })),
    priority: project.priority,
    status: project.status,
    startDate: project.startDate?.toISOString().slice(0, 10) ?? null,
    deadline: project.deadline?.toISOString().slice(0, 10) ?? null,
    budget: project.budget === null ? null : Number(project.budget),
    technologies: project.technologies,
    originIdea: project.originIdea,
    progress:
      counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100),
    taskTotal: counts.total,
    taskDone: counts.done,
    version: project.version,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    archivedAt: project.archivedAt?.toISOString() ?? null,
  };
}

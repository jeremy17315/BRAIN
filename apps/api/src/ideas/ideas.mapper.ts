import type { Idea } from '@brain/shared';
import type { Prisma } from '@prisma/client';

export const ideaInclude = {
  category: true,
  tags: { include: { tag: true } },
  transformedProject: { select: { id: true, name: true } },
} satisfies Prisma.IdeaInclude;

export type IdeaWithRelations = Prisma.IdeaGetPayload<{
  include: typeof ideaInclude;
}>;

export function mapIdea(idea: IdeaWithRelations): Idea {
  return {
    id: idea.id,
    title: idea.title,
    description: idea.description,
    notes: idea.notes,
    category: idea.category
      ? {
          id: idea.category.id,
          name: idea.category.name,
          color: idea.category.color,
          icon: idea.category.icon,
          createdAt: idea.category.createdAt.toISOString(),
          updatedAt: idea.category.updatedAt.toISOString(),
        }
      : null,
    tags: idea.tags
      .filter((relation) => !relation.tag.deletedAt)
      .map((relation) => ({
        id: relation.tag.id,
        name: relation.tag.name,
        color: relation.tag.color,
        createdAt: relation.tag.createdAt.toISOString(),
        updatedAt: relation.tag.updatedAt.toISOString(),
      })),
    priority: idea.priority,
    status: idea.status,
    version: idea.version,
    transformedProject: idea.transformedProject,
    createdAt: idea.createdAt.toISOString(),
    updatedAt: idea.updatedAt.toISOString(),
    archivedAt: idea.archivedAt?.toISOString() ?? null,
  };
}

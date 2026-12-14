import type { Resource } from '@brain/shared';
import type { Prisma } from '@prisma/client';
import { mapAttachment, mapCategory } from '../common/mappers.js';

export const resourceInclude = {
  category: true,
  project: { select: { id: true, name: true } },
  attachments: { where: { deletedAt: null } },
} satisfies Prisma.ResourceInclude;

export type ResourceWithRelations = Prisma.ResourceGetPayload<{
  include: typeof resourceInclude;
}>;

export function mapResource(resource: ResourceWithRelations): Resource {
  return {
    id: resource.id,
    type: resource.type,
    title: resource.title,
    description: resource.description,
    url: resource.url,
    category: mapCategory(resource.category),
    project: resource.project,
    attachments: resource.attachments.map(mapAttachment),
    metadata: resource.metadata as Record<string, unknown> | null,
    version: resource.version,
    createdAt: resource.createdAt.toISOString(),
    updatedAt: resource.updatedAt.toISOString(),
    archivedAt: resource.archivedAt?.toISOString() ?? null,
  };
}

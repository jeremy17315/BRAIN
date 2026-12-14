import type { Note } from '@brain/shared';
import type { Prisma } from '@prisma/client';
import { mapAttachment, mapCategory, mapTag } from '../common/mappers.js';

export const noteInclude = {
  category: true,
  project: { select: { id: true, name: true } },
  tags: { include: { tag: true } },
  attachments: { where: { deletedAt: null } },
} satisfies Prisma.NoteInclude;

export type NoteWithRelations = Prisma.NoteGetPayload<{
  include: typeof noteInclude;
}>;

export function mapNote(note: NoteWithRelations): Note {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    category: mapCategory(note.category),
    project: note.project,
    tags: note.tags
      .filter((relation) => !relation.tag.deletedAt)
      .map((relation) => mapTag(relation.tag)),
    attachments: note.attachments.map(mapAttachment),
    version: note.version,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
    archivedAt: note.archivedAt?.toISOString() ?? null,
  };
}

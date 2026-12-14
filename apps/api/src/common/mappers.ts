import type { Attachment, Category, Tag } from '@brain/shared';
import type {
  Attachment as AttachmentRecord,
  Category as CategoryRecord,
  Tag as TagRecord,
} from '@prisma/client';

export function mapCategory(category: CategoryRecord | null): Category | null {
  if (!category) {
    return null;
  }
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    icon: category.icon,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function mapTag(tag: TagRecord): Tag {
  return {
    id: tag.id,
    name: tag.name,
    color: tag.color,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  };
}

export function mapAttachment(attachment: AttachmentRecord): Attachment {
  return {
    id: attachment.id,
    noteId: attachment.noteId,
    resourceId: attachment.resourceId,
    fileName: attachment.fileName,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
    sizeBytes: Number(attachment.sizeBytes),
    checksumSha256: attachment.checksumSha256,
    createdAt: attachment.createdAt.toISOString(),
  };
}

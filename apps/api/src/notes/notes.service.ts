import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Note, Paginated } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { assertVersion, versionFilter } from '../common/versioning.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { TagsService } from '../tags/tags.service.js';
import type {
  CreateNoteDto,
  ListNotesQueryDto,
  UpdateNoteDto,
} from './dto/note.dto.js';
import { mapNote, noteInclude } from './notes.mapper.js';

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly projects: ProjectsService,
    private readonly tags: TagsService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(
    userId: string,
    query: ListNotesQueryDto,
  ): Promise<Paginated<Note>> {
    const where: Prisma.NoteWhereInput = {
      userId,
      deletedAt: null,
      archivedAt: query.archived ? { not: null } : null,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.tag
        ? { tags: { some: { tag: { name: query.tag.toLowerCase() } } } }
        : {}),
      ...(query.q
        ? {
            OR: ['title', 'content'].map((field) => ({
              [field]: { contains: query.q, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const orderBy: Prisma.NoteOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'title'
          ? { title: 'asc' }
          : query.sort === 'updated'
            ? { updatedAt: 'desc' }
            : { createdAt: 'desc' };
    const [notes, total] = await this.prisma.$transaction([
      this.prisma.note.findMany({
        where,
        include: noteInclude,
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.note.count({ where }),
    ]);
    return {
      items: notes.map(mapNote),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findOne(userId: string, id: string): Promise<Note> {
    const note = await this.prisma.note.findFirst({
      where: { id, userId, deletedAt: null },
      include: noteInclude,
    });
    if (!note) {
      throw new NotFoundException('Note introuvable.');
    }
    return mapNote(note);
  }

  async create(userId: string, dto: CreateNoteDto): Promise<Note> {
    await this.categories.assertOwned(userId, dto.categoryId);
    await this.projects.assertOwned(userId, dto.projectId);
    const id = await this.prisma.$transaction(async (transaction) => {
      const tagIds = await this.tags.resolve(userId, dto.tags, transaction);
      const note = await transaction.note.create({
        data: {
          userId,
          title: dto.title.trim(),
          content: dto.content,
          categoryId: dto.categoryId ?? null,
          projectId: dto.projectId ?? null,
        },
      });
      if (tagIds.length > 0) {
        await transaction.noteTag.createMany({
          data: tagIds.map((tagId) => ({ noteId: note.id, tagId })),
        });
      }
      return note.id;
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'NOTE', id, 'note.created', {
      title: result.title,
    });
    return result;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateNoteDto,
    expectedVersion?: number,
  ): Promise<Note> {
    const current = await this.prisma.note.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!current) {
      throw new NotFoundException('Note introuvable.');
    }
    assertVersion(current.version, expectedVersion);
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }
    // Un lien inchangé reste accepté même si le projet a été supprimé depuis.
    if (dto.projectId !== undefined && dto.projectId !== current.projectId) {
      await this.projects.assertOwned(userId, dto.projectId);
    }
    const { tags: tagNames, ...scalar } = dto;
    if (Object.keys(scalar).length === 0 && tagNames === undefined) {
      throw new BadRequestException('Aucune modification fournie.');
    }
    await this.prisma.$transaction(async (transaction) => {
      await transaction.note.update({
        where: { id, ...versionFilter(expectedVersion) },
        data: { ...scalar, version: { increment: 1 } },
      });
      if (tagNames !== undefined) {
        const tagIds = await this.tags.resolve(userId, tagNames, transaction);
        await transaction.noteTag.deleteMany({ where: { noteId: id } });
        if (tagIds.length > 0) {
          await transaction.noteTag.createMany({
            data: tagIds.map((tagId) => ({ noteId: id, tagId })),
          });
        }
      }
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'NOTE', id, 'note.updated', {
      title: result.title,
    });
    return result;
  }

  async archive(userId: string, id: string): Promise<Note> {
    const note = await this.prisma.note.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!note) {
      throw new NotFoundException('Note introuvable.');
    }
    await this.prisma.note.update({
      where: { id },
      data: { archivedAt: new Date(), version: { increment: 1 } },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'NOTE', id, 'note.archived', {
      title: result.title,
    });
    return result;
  }

  async restore(userId: string, id: string): Promise<Note> {
    const note = await this.prisma.note.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!note) {
      throw new NotFoundException('Note introuvable.');
    }
    if (!note.archivedAt) {
      throw new BadRequestException("Cette note n'est pas archivée.");
    }
    await this.prisma.note.update({
      where: { id },
      data: { archivedAt: null, version: { increment: 1 } },
    });
    const result = await this.findOne(userId, id);
    await this.activities?.record(userId, 'NOTE', id, 'note.restored', {
      title: result.title,
    });
    return result;
  }

  async remove(
    userId: string,
    id: string,
    expectedVersion?: number,
  ): Promise<void> {
    const note = await this.prisma.note.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!note) {
      throw new NotFoundException('Note introuvable.');
    }
    assertVersion(note.version, expectedVersion);
    await this.prisma.note.update({
      where: { id, ...versionFilter(expectedVersion) },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date(),
        version: { increment: 1 },
      },
    });
    await this.activities?.record(userId, 'NOTE', id, 'note.deleted', {
      title: note.title,
    });
  }
}

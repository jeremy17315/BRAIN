import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import type { Tag } from '@brain/shared';
import type { Prisma, Tag as TagRecord } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import type { CreateTagDto } from './dto/tag.dto.js';

type DbClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class TagsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(userId: string): Promise<Tag[]> {
    const tags = await this.prisma.tag.findMany({
      where: { userId, deletedAt: null },
      orderBy: { name: 'asc' },
    });
    return tags.map((tag) => this.toResponse(tag));
  }

  async create(userId: string, dto: CreateTagDto): Promise<Tag> {
    const tag = await this.prisma.tag.upsert({
      where: { userId_name: { userId, name: dto.name } },
      create: { userId, name: dto.name, color: dto.color ?? null },
      update: {
        deletedAt: null,
        ...(dto.color === undefined ? {} : { color: dto.color }),
      },
    });
    await this.activities?.record(userId, 'TAG', tag.id, 'tag.created', {
      title: tag.name,
    });
    return this.toResponse(tag);
  }

  async remove(userId: string, id: string): Promise<void> {
    const tag = await this.prisma.tag.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!tag) {
      throw new NotFoundException('Tag introuvable.');
    }
    await this.prisma.tag.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.activities?.record(userId, 'TAG', id, 'tag.deleted', {
      title: tag.name,
    });
  }

  async resolve(
    userId: string,
    names: string[] | undefined,
    db: DbClient = this.prisma,
  ): Promise<string[]> {
    const normalized = Array.from(
      new Set(
        (names ?? []).map((name) => name.trim().toLowerCase()).filter(Boolean),
      ),
    );
    const ids: string[] = [];
    for (const name of normalized) {
      const tag = await db.tag.upsert({
        where: { userId_name: { userId, name } },
        create: { userId, name },
        update: { deletedAt: null },
      });
      ids.push(tag.id);
    }
    return ids;
  }

  private toResponse(tag: TagRecord): Tag {
    return {
      id: tag.id,
      name: tag.name,
      color: tag.color,
      createdAt: tag.createdAt.toISOString(),
      updatedAt: tag.updatedAt.toISOString(),
    };
  }
}

import { Injectable } from '@nestjs/common';
import type { Activity } from '@brain/shared';
import type { EntityType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

type DbClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    userId: string,
    entityType: EntityType,
    entityId: string,
    action: string,
    metadata?: Prisma.InputJsonValue,
    db: DbClient = this.prisma,
  ): Promise<void> {
    await db.activity.create({
      data: {
        userId,
        entityType,
        entityId,
        action,
        ...(metadata === undefined ? {} : { metadata }),
      },
    });
  }

  async findRecent(
    userId: string,
    limit = 10,
    entityType?: EntityType,
  ): Promise<Activity[]> {
    const activities = await this.prisma.activity.findMany({
      where: { userId, ...(entityType ? { entityType } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return activities.map((activity) => ({
      id: activity.id,
      entityType: activity.entityType,
      entityId: activity.entityId,
      action: activity.action,
      metadata: activity.metadata as Record<string, unknown> | null,
      createdAt: activity.createdAt.toISOString(),
    }));
  }
}

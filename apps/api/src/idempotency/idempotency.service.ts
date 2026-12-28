import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

/** Au-delà, une requête restée sans résultat est considérée comme interrompue. */
const ABANDONED_AFTER_MS = 2 * 60_000;
const RETENTION_MS = 30 * 24 * 60 * 60_000;

export type IdempotencyClaim =
  { replayed: false } | { replayed: true; result: Prisma.JsonValue };

@Injectable()
export class IdempotencyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Réserve la clé avant d'exécuter la requête, ou rend le résultat obtenu la
   * première fois. L'unicité en base départage deux requêtes simultanées.
   */
  async claim(
    userId: string,
    key: string,
    target: string,
  ): Promise<IdempotencyClaim> {
    const now = new Date();
    await this.prisma.idempotencyRecord.deleteMany({
      where: {
        userId,
        createdAt: { lt: new Date(now.getTime() - RETENTION_MS) },
      },
    });
    const { count } = await this.prisma.idempotencyRecord.createMany({
      data: [{ userId, key, target, createdAt: now }],
      skipDuplicates: true,
    });
    if (count === 1) {
      return { replayed: false };
    }

    const existing = await this.prisma.idempotencyRecord.findUnique({
      where: { userId_key: { userId, key } },
    });
    if (existing && existing.target !== target) {
      throw new UnprocessableEntityException(
        'Cette clé Idempotency-Key a déjà servi pour une autre requête.',
      );
    }
    if (existing?.completedAt) {
      return { replayed: true, result: existing.result };
    }
    if (
      existing &&
      now.getTime() - existing.createdAt.getTime() > ABANDONED_AFTER_MS
    ) {
      const takenOver = await this.prisma.idempotencyRecord.updateMany({
        where: {
          id: existing.id,
          completedAt: null,
          createdAt: existing.createdAt,
        },
        data: { createdAt: now },
      });
      if (takenOver.count === 1) {
        return { replayed: false };
      }
    }
    throw new ServiceUnavailableException(
      'Cette modification est déjà en cours de traitement.',
    );
  }

  async complete(userId: string, key: string, body: unknown): Promise<void> {
    await this.prisma.idempotencyRecord.update({
      where: { userId_key: { userId, key } },
      data: { result: this.summarize(body), completedAt: new Date() },
    });
  }

  /** La requête a échoué sans rien modifier : la même clé peut resservir. */
  async release(userId: string, key: string): Promise<void> {
    await this.prisma.idempotencyRecord.deleteMany({
      where: { userId, key, completedAt: null },
    });
  }

  /** Le contenu n'est pas recopié : il survivrait sinon à sa suppression définitive. */
  private summarize(
    body: unknown,
  ): Prisma.InputJsonValue | typeof Prisma.DbNull {
    if (typeof body !== 'object' || body === null || !('id' in body)) {
      return Prisma.DbNull;
    }
    const { id } = body;
    const version = 'version' in body ? body.version : undefined;
    return {
      ...(typeof id === 'string' ? { id } : {}),
      ...(typeof version === 'number' ? { version } : {}),
    };
  }
}

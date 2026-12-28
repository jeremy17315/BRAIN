import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { SYNC_USER_HEADER, SYNC_USER_MISMATCH_CODE } from '@brain/shared';
import { Prisma } from '@prisma/client';
import { catchError, mergeMap, Observable, of } from 'rxjs';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { VersionConflictException } from '../common/versioning.js';
import { IdempotencyService } from './idempotency.service.js';

const MUTATIONS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const KEY_PATTERN = /^[\w-]{8,100}$/;

/**
 * Applique une seule fois une modification envoyée avec `Idempotency-Key`,
 * même si le client la rejoue faute d'avoir reçu la première réponse.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(private readonly idempotency: IdempotencyService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const key = request.header('idempotency-key');
    const userId = request.user?.id;
    if (!key || !userId || !MUTATIONS.has(request.method)) {
      return next.handle();
    }
    if (!KEY_PATTERN.test(key)) {
      throw new BadRequestException("L'en-tête Idempotency-Key est invalide.");
    }
    this.assertSameUser(request, userId);

    const path = request.originalUrl.split('?')[0];
    const claim = await this.idempotency.claim(
      userId,
      key,
      `${request.method} ${path}`,
    );
    if (claim.replayed) {
      return of(claim.result ?? undefined);
    }

    return next.handle().pipe(
      mergeMap(async (body: unknown) => {
        try {
          await this.idempotency.complete(userId, key, body);
        } catch (error) {
          // La modification est faite : la signaler en échec provoquerait un doublon.
          this.logger.error('Résultat idempotent non enregistré.', error);
        }
        return body;
      }),
      catchError(async (error: unknown) => {
        await this.idempotency.release(userId, key);
        throw this.isVersionRace(request, error)
          ? new VersionConflictException(null)
          : error;
      }),
    );
  }

  /** Les modifications en attente d'un compte ne doivent pas atterrir dans un autre. */
  private assertSameUser(request: AuthenticatedRequest, userId: string): void {
    const author = request.header(SYNC_USER_HEADER);
    if (author && author !== userId) {
      throw new ForbiddenException({
        statusCode: HttpStatus.FORBIDDEN,
        error: 'Forbidden',
        code: SYNC_USER_MISMATCH_CODE,
        message: 'Cette modification a été faite avec un autre compte.',
      });
    }
  }

  /** `versionFilter` n'a plus trouvé la ligne : une autre écriture est passée avant. */
  private isVersionRace(request: AuthenticatedRequest, error: unknown) {
    return (
      request.header('if-match') !== undefined &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    );
  }
}

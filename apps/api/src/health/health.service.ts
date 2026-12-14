import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { API_SERVICE_NAME } from '@brain/shared';
import type { LiveHealthResponse, ReadyHealthResponse } from '@brain/shared';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  getLiveness(): LiveHealthResponse {
    return {
      status: 'ok',
      service: API_SERVICE_NAME,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version ?? '0.1.0',
    };
  }

  async getReadiness(): Promise<ReadyHealthResponse> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        service: API_SERVICE_NAME,
        database: 'up',
        timestamp: new Date().toISOString(),
      };
    } catch {
      this.logger.warn(
        'La vérification de disponibilité de PostgreSQL a échoué.',
      );
      throw new ServiceUnavailableException({
        status: 'error',
        service: API_SERVICE_NAME,
        database: 'down',
        timestamp: new Date().toISOString(),
      } satisfies ReadyHealthResponse);
    }
  }
}

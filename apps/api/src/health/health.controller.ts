import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { LiveHealthResponse, ReadyHealthResponse } from '@brain/shared';
import { HealthService } from './health.service.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('live')
  @ApiOkResponse({ description: "L'API répond, indépendamment de PostgreSQL." })
  live(): LiveHealthResponse {
    return this.healthService.getLiveness();
  }

  @Get()
  @ApiOkResponse({ description: "L'API et PostgreSQL sont disponibles." })
  @ApiServiceUnavailableResponse({
    description: 'PostgreSQL est indisponible.',
  })
  ready(): Promise<ReadyHealthResponse> {
    return this.healthService.getReadiness();
  }

  @Get('ready')
  @ApiOkResponse({
    description: 'Alias explicite de la vérification de disponibilité.',
  })
  @ApiServiceUnavailableResponse({
    description: 'PostgreSQL est indisponible.',
  })
  readiness(): Promise<ReadyHealthResponse> {
    return this.healthService.getReadiness();
  }
}

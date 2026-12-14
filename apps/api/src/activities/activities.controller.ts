import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Activity, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ActivitiesService } from './activities.service.js';
import { ListActivitiesQueryDto } from './dto/activities.dto.js';

@ApiTags('Activities')
@ApiBearerAuth()
@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}

  @Get()
  findRecent(
    @CurrentUser() user: UserProfile,
    @Query() query: ListActivitiesQueryDto,
  ): Promise<Activity[]> {
    return this.activities.findRecent(user.id, query.limit, query.entityType);
  }
}

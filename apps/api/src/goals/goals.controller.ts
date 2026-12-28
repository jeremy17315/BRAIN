import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import type { Goal, Paginated, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ExpectedVersion } from '../common/decorators/expected-version.decorator.js';
import {
  CreateGoalDto,
  ListGoalsQueryDto,
  UpdateGoalDto,
} from './dto/goal.dto.js';
import { GoalsService } from './goals.service.js';

@ApiTags('Goals')
@ApiBearerAuth()
@Controller('goals')
export class GoalsController {
  constructor(private readonly goals: GoalsService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ListGoalsQueryDto,
  ): Promise<Paginated<Goal>> {
    return this.goals.findAll(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Goal> {
    return this.goals.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateGoalDto,
  ): Promise<Goal> {
    return this.goals.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGoalDto,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<Goal> {
    return this.goals.update(user.id, id, dto, expectedVersion);
  }

  @Post(':id/archive')
  archive(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Goal> {
    return this.goals.archive(user.id, id);
  }

  @Post(':id/restore')
  restore(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Goal> {
    return this.goals.restore(user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<void> {
    return this.goals.remove(user.id, id, expectedVersion);
  }
}

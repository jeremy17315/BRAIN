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
import type { Idea, Paginated, Project, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ExpectedVersion } from '../common/decorators/expected-version.decorator.js';
import {
  CreateIdeaDto,
  ListIdeasQueryDto,
  UpdateIdeaDto,
} from './dto/idea.dto.js';
import { TransformIdeaDto } from './dto/transform-idea.dto.js';
import { IdeasService } from './ideas.service.js';

@ApiTags('Ideas')
@ApiBearerAuth()
@Controller('ideas')
export class IdeasController {
  constructor(private readonly ideas: IdeasService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ListIdeasQueryDto,
  ): Promise<Paginated<Idea>> {
    return this.ideas.findAll(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Idea> {
    return this.ideas.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateIdeaDto,
  ): Promise<Idea> {
    return this.ideas.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIdeaDto,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<Idea> {
    return this.ideas.update(user.id, id, dto, expectedVersion);
  }

  @Post(':id/archive')
  archive(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Idea> {
    return this.ideas.archive(user.id, id);
  }

  @Post(':id/restore')
  restore(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Idea> {
    return this.ideas.restore(user.id, id);
  }

  @Post(':id/transform')
  transform(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TransformIdeaDto,
  ): Promise<Project> {
    return this.ideas.transform(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<void> {
    return this.ideas.remove(user.id, id, expectedVersion);
  }
}

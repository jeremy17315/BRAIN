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
import type { Paginated, Project, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ExpectedVersion } from '../common/decorators/expected-version.decorator.js';
import {
  CreateProjectDto,
  ListProjectsQueryDto,
  UpdateProjectDto,
} from './dto/project.dto.js';
import { ProjectsService } from './projects.service.js';

@ApiTags('Projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ListProjectsQueryDto,
  ): Promise<Paginated<Project>> {
    return this.projects.findAll(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Project> {
    return this.projects.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateProjectDto,
  ): Promise<Project> {
    return this.projects.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<Project> {
    return this.projects.update(user.id, id, dto, expectedVersion);
  }

  @Post(':id/duplicate')
  duplicate(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Project> {
    return this.projects.duplicate(user.id, id);
  }

  @Post(':id/archive')
  archive(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Project> {
    return this.projects.archive(user.id, id);
  }

  @Post(':id/restore')
  restore(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Project> {
    return this.projects.restore(user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<void> {
    return this.projects.remove(user.id, id, expectedVersion);
  }
}

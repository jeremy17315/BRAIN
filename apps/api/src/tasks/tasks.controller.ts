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
import type { Paginated, SubTask, Task, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ExpectedVersion } from '../common/decorators/expected-version.decorator.js';
import {
  CreateSubTaskDto,
  CreateTaskDto,
  ListTasksQueryDto,
  UpdateSubTaskDto,
  UpdateTaskDto,
} from './dto/task.dto.js';
import { TasksService } from './tasks.service.js';

@ApiTags('Tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ListTasksQueryDto,
  ): Promise<Paginated<Task>> {
    return this.tasks.findAll(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Task> {
    return this.tasks.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateTaskDto,
  ): Promise<Task> {
    return this.tasks.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<Task> {
    return this.tasks.update(user.id, id, dto, expectedVersion);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<void> {
    return this.tasks.remove(user.id, id, expectedVersion);
  }

  @Post(':taskId/subtasks')
  createSubTask(
    @CurrentUser() user: UserProfile,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: CreateSubTaskDto,
  ): Promise<SubTask> {
    return this.tasks.createSubTask(user.id, taskId, dto);
  }

  @Patch(':taskId/subtasks/:subTaskId')
  updateSubTask(
    @CurrentUser() user: UserProfile,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('subTaskId', ParseUUIDPipe) subTaskId: string,
    @Body() dto: UpdateSubTaskDto,
  ): Promise<SubTask> {
    return this.tasks.updateSubTask(user.id, taskId, subTaskId, dto);
  }

  @Delete(':taskId/subtasks/:subTaskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  removeSubTask(
    @CurrentUser() user: UserProfile,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('subTaskId', ParseUUIDPipe) subTaskId: string,
  ): Promise<void> {
    return this.tasks.removeSubTask(user.id, taskId, subTaskId);
  }
}

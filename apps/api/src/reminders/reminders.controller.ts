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
import type { Paginated, Reminder, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import {
  CreateReminderDto,
  ListRemindersQueryDto,
  UpdateReminderDto,
} from './dto/reminder.dto.js';
import { RemindersService } from './reminders.service.js';

@ApiTags('Reminders')
@ApiBearerAuth()
@Controller('reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ListRemindersQueryDto,
  ): Promise<Paginated<Reminder>> {
    return this.reminders.findAll(user.id, query);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateReminderDto,
  ): Promise<Reminder> {
    return this.reminders.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReminderDto,
  ): Promise<Reminder> {
    return this.reminders.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.reminders.remove(user.id, id);
  }
}

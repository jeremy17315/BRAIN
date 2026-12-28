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
import type { CalendarEvent, CalendarItem, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ExpectedVersion } from '../common/decorators/expected-version.decorator.js';
import { CalendarService } from './calendar.service.js';
import {
  CalendarQueryDto,
  CreateCalendarEventDto,
  UpdateCalendarEventDto,
} from './dto/calendar.dto.js';

@ApiTags('Calendar')
@ApiBearerAuth()
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get()
  getCalendar(
    @CurrentUser() user: UserProfile,
    @Query() query: CalendarQueryDto,
  ): Promise<CalendarItem[]> {
    return this.calendar.getCalendar(user.id, query);
  }

  @Get('events')
  findEvents(
    @CurrentUser() user: UserProfile,
    @Query() query: CalendarQueryDto,
  ): Promise<CalendarEvent[]> {
    return this.calendar.findEvents(user.id, query);
  }

  @Get('events/:id')
  findEvent(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CalendarEvent> {
    return this.calendar.findEvent(user.id, id);
  }

  @Post('events')
  createEvent(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateCalendarEventDto,
  ): Promise<CalendarEvent> {
    return this.calendar.createEvent(user.id, dto);
  }

  @Patch('events/:id')
  updateEvent(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCalendarEventDto,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<CalendarEvent> {
    return this.calendar.updateEvent(user.id, id, dto, expectedVersion);
  }

  @Delete('events/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  removeEvent(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
    @ExpectedVersion() expectedVersion?: number,
  ): Promise<void> {
    return this.calendar.removeEvent(user.id, id, expectedVersion);
  }
}

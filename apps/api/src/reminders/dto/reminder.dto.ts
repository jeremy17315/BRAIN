import { PartialType } from '@nestjs/swagger';
import { ReminderChannel, ReminderStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/query.dto.js';

export class CreateReminderDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsDateString()
  remindAt!: string;

  @IsOptional()
  @IsEnum(ReminderChannel)
  channel?: ReminderChannel;

  @IsOptional()
  @IsUUID()
  taskId?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  calendarEventId?: string;
}

export class UpdateReminderDto extends PartialType(CreateReminderDto) {
  @IsOptional()
  @IsEnum(ReminderStatus)
  status?: ReminderStatus;
}

export class ListRemindersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsEnum(ReminderStatus)
  status?: ReminderStatus;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sort?: 'asc' | 'desc';
}

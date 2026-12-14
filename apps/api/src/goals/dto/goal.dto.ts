import { PartialType } from '@nestjs/swagger';
import { GoalStatus, Priority } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  EmptyToUndefined,
  PaginationQueryDto,
} from '../../common/dto/query.dto.js';

const ACTIVE_GOAL_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'ON_HOLD',
  'ACHIEVED',
  'ABANDONED',
];

export class CreateGoalDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate?: string | null;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  targetDate?: string | null;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsIn(ACTIVE_GOAL_STATUSES)
  status?: GoalStatus;

  @Transform(({ value }) =>
    value === '' || value === undefined ? undefined : Number(value),
  )
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID(undefined, { each: true })
  projectIds?: string[];
}

export class UpdateGoalDto extends PartialType(CreateGoalDto) {}

export class ListGoalsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsEnum(GoalStatus)
  status?: GoalStatus;

  @IsOptional()
  @IsIn(['true'])
  archived?: 'true';

  @IsOptional()
  @IsIn(['recent', 'oldest', 'title', 'target'])
  sort?: 'recent' | 'oldest' | 'title' | 'target';
}

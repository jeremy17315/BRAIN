import { PartialType } from '@nestjs/swagger';
import { Priority } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  EmptyToUndefined,
  PaginationQueryDto,
} from '../../common/dto/query.dto.js';

export class CreateIdeaDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsIn(['NEW', 'TO_STUDY', 'PLANNED', 'ABANDONED'])
  status?: 'NEW' | 'TO_STUDY' | 'PLANNED' | 'ABANDONED';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  tags?: string[];
}

export class UpdateIdeaDto extends PartialType(CreateIdeaDto) {
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @IsIn(['NEW', 'TO_STUDY', 'PLANNED', 'ABANDONED'])
  status?: 'NEW' | 'TO_STUDY' | 'PLANNED' | 'ABANDONED';
}

export class ListIdeasQueryDto extends PaginationQueryDto {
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
  @IsEnum(Priority)
  priority?: Priority;

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(['NEW', 'TO_STUDY', 'PLANNED', 'TRANSFORMED', 'ABANDONED', 'ARCHIVED'])
  status?:
    'NEW' | 'TO_STUDY' | 'PLANNED' | 'TRANSFORMED' | 'ABANDONED' | 'ARCHIVED';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  tag?: string;

  @IsOptional()
  @IsIn(['recent', 'oldest', 'title'])
  sort?: 'recent' | 'oldest' | 'title';
}

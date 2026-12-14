import { EntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListActivitiesQueryDto {
  @Transform(({ value }) =>
    value === '' || value === undefined ? 10 : Number(value),
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;

  @IsOptional()
  @IsEnum(EntityType)
  entityType?: EntityType;
}

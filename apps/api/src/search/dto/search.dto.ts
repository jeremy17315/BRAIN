import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SearchQueryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  q!: string;

  @IsOptional()
  @IsString()
  types?: string;

  @Transform(({ value }) =>
    value === '' || value === undefined ? 20 : Number(value),
  )
  @IsInt()
  @Min(1)
  @Max(30)
  limit: number = 20;
}

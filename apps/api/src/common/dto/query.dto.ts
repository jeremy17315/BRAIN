import { Transform } from 'class-transformer';
import type { TransformFnParams } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export function EmptyToUndefined(): PropertyDecorator {
  return Transform(({ value }: TransformFnParams) =>
    value === '' ? undefined : value,
  );
}

export class PaginationQueryDto {
  @Transform(({ value }) =>
    value === undefined || value === '' ? 1 : Number(value),
  )
  @IsInt()
  @Min(1)
  page: number = 1;

  @Transform(({ value }) =>
    value === undefined || value === '' ? 20 : Number(value),
  )
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}

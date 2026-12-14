import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ArchivesQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsIn(['IDEA', 'PROJECT', 'NOTE', 'RESOURCE', 'GOAL'])
  type?: 'IDEA' | 'PROJECT' | 'NOTE' | 'RESOURCE' | 'GOAL';
}

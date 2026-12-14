import { IsOptional, IsUUID } from 'class-validator';

export class UploadAttachmentDto {
  @IsOptional()
  @IsUUID()
  noteId?: string;

  @IsOptional()
  @IsUUID()
  resourceId?: string;
}

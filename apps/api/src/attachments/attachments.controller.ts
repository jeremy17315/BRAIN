import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiNoContentResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Attachment, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { AttachmentsService } from './attachments.service.js';
import { UploadAttachmentDto } from './dto/attachment.dto.js';

@ApiTags('Attachments')
@ApiBearerAuth()
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: 'Fichier et identifiant noteId ou resourceId.' })
  upload(
    @CurrentUser() user: UserProfile,
    @Body() dto: UploadAttachmentDto,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<Attachment> {
    return this.attachments.upload(user.id, dto, file);
  }

  @Get(':id')
  getMetadata(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Attachment> {
    return this.attachments.getMetadata(user.id, id);
  }

  @Get(':id/download')
  async download(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const { attachment, stream } = await this.attachments.open(user.id, id);
    const fallback = attachment.originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return new StreamableFile(stream, {
      type: attachment.mimeType,
      length: Number(attachment.sizeBytes),
      disposition: `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.attachments.remove(user.id, id);
  }
}

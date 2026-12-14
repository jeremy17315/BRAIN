import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import type { ArchiveResponse, ArchiveType, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ArchivesService } from './archives.service.js';
import { ArchivesQueryDto } from './dto/archives.dto.js';

@ApiTags('Archives')
@ApiBearerAuth()
@Controller('archives')
export class ArchivesController {
  constructor(private readonly archives: ArchivesService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserProfile,
    @Query() query: ArchivesQueryDto,
  ): Promise<ArchiveResponse> {
    return this.archives.findAll(user.id, query.q, query.type);
  }

  @Delete(':type/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  purge(
    @CurrentUser() user: UserProfile,
    @Param('type') type: ArchiveType,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('confirm') confirmation?: string,
  ): Promise<void> {
    return this.archives.purge(user.id, type, id, confirmation);
  }
}

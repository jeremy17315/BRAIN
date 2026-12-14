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
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import type { Tag, UserProfile } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CreateTagDto } from './dto/tag.dto.js';
import { TagsService } from './tags.service.js';

@ApiTags('Tags')
@ApiBearerAuth()
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  findAll(@CurrentUser() user: UserProfile): Promise<Tag[]> {
    return this.tags.findAll(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: UserProfile,
    @Body() dto: CreateTagDto,
  ): Promise<Tag> {
    return this.tags.create(user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: UserProfile,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.tags.remove(user.id, id);
  }
}

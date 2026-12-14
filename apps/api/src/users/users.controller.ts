import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { UserProfile } from '@brain/shared';
import {
  CurrentSessionId,
  CurrentUser,
} from '../common/decorators/current-user.decorator.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOkResponse({ description: 'Profil de l’utilisateur authentifié.' })
  getProfile(@CurrentUser() user: UserProfile): UserProfile {
    return user;
  }

  @Patch('me')
  @ApiOkResponse({ description: 'Profil mis à jour.' })
  updateProfile(
    @CurrentUser() user: UserProfile,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserProfile> {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description: 'Mot de passe modifié et autres sessions révoquées.',
  })
  changePassword(
    @CurrentUser() user: UserProfile,
    @CurrentSessionId() sessionId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    return this.usersService.changePassword(user.id, sessionId, dto);
  }
}

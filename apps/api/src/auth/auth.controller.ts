import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthResponse, LogoutResponse, UserProfile } from '@brain/shared';
import { AUTH_REFRESH_COOKIE } from '@brain/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { AuthCookiesService } from './cookies.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly cookies: AuthCookiesService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOkResponse({
    description: 'Connexion réussie et création de la session.',
  })
  @ApiUnauthorizedResponse({ description: 'Identifiants invalides.' })
  async login(
    @Body() dto: LoginDto,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const auth = await this.authService.login(dto, { ipAddress, userAgent });
    this.cookies.set(response, auth);
    return auth;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOkResponse({
    description: 'Session renouvelée avec rotation du refresh token.',
  })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: AuthenticatedRequest,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const cookieToken = request.cookies?.[AUTH_REFRESH_COOKIE] as
      string | undefined;
    const auth = await this.authService.refresh(
      dto.refreshToken ?? cookieToken,
      {
        ipAddress,
        userAgent,
      },
    );
    this.cookies.set(response, auth);
    return auth;
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Session révoquée si elle existe.' })
  async logout(
    @Body() dto: RefreshTokenDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LogoutResponse> {
    const cookieToken = request.cookies?.[AUTH_REFRESH_COOKIE] as
      string | undefined;
    await this.authService.logout(dto.refreshToken ?? cookieToken);
    this.cookies.clear(response);
    return { success: true };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Utilisateur associé au jeton d’accès.' })
  me(@CurrentUser() user: UserProfile): UserProfile {
    return user;
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import {
  AUTH_ACCESS_COOKIE,
  AUTH_REFRESH_COOKIE,
  AUTH_REFRESH_COOKIE_PATH,
} from '@brain/shared';
import type { AuthResponse } from '@brain/shared';
import { EnvironmentVariables } from '../config/environment.js';

@Injectable()
export class AuthCookiesService {
  constructor(private readonly config: ConfigService<EnvironmentVariables>) {}

  set(response: Response, auth: AuthResponse): void {
    response.cookie(
      AUTH_ACCESS_COOKIE,
      auth.accessToken,
      this.options('/', auth.accessTokenExpiresIn * 1000),
    );
    response.cookie(
      AUTH_REFRESH_COOKIE,
      auth.refreshToken,
      this.options(AUTH_REFRESH_COOKIE_PATH, auth.refreshTokenExpiresIn * 1000),
    );
  }

  clear(response: Response): void {
    response.clearCookie(AUTH_ACCESS_COOKIE, this.options('/'));
    response.clearCookie(
      AUTH_REFRESH_COOKIE,
      this.options(AUTH_REFRESH_COOKIE_PATH),
    );
  }

  private options(path: string, maxAge?: number): CookieOptions {
    const domain = this.config.get<string>('COOKIE_DOMAIN');
    return {
      httpOnly: true,
      secure: this.config.getOrThrow('COOKIE_SECURE'),
      sameSite: 'lax',
      path,
      ...(domain ? { domain } : {}),
      ...(maxAge === undefined ? {} : { maxAge }),
    };
  }
}

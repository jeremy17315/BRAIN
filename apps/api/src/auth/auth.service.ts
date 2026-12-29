import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthResponse, UserProfile } from '@brain/shared';
import argon2 from 'argon2';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { EnvironmentVariables } from '../config/environment.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import type {
  AccessTokenPayload,
  AuthenticatedContext,
  RequestMetadata,
} from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';

const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$dDBctipJmxFPNcv7T8a8Nw$pAzguV+N8Jcq8JW7SkH9JxhwpIr1a1ueheIVDKI7pe4';
/** Délai pendant lequel un jeton déjà renouvelé redonne le même successeur. */
const REFRESH_GRACE_MS = 30_000;
const TOKEN_ISSUER = 'brain-api';
const TOKEN_AUDIENCE = 'brain-clients';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvironmentVariables>,
  ) {}

  async login(dto: LoginDto, metadata: RequestMetadata): Promise<AuthResponse> {
    const user = await this.users.findByEmailForAuth(dto.email);
    const passwordValid = await argon2.verify(
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
      dto.password,
    );

    if (!user || !passwordValid || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('Identifiants invalides.');
    }

    const profile = await this.users.markLoggedIn(user.id);
    const refreshToken = this.generateRefreshToken();
    const refreshTtl = this.config.getOrThrow<number>(
      'REFRESH_TOKEN_TTL_SECONDS',
    );
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
        userAgent: metadata.userAgent ?? null,
        ipAddress: metadata.ipAddress ?? null,
      },
    });

    return this.createAuthResponse(profile, session.id, refreshToken);
  }

  async refresh(
    refreshToken: string | undefined,
    metadata: RequestMetadata,
  ): Promise<AuthResponse> {
    if (!refreshToken) {
      throw new UnauthorizedException('Session expirée.');
    }

    const currentHash = this.hashRefreshToken(refreshToken);
    const nextRefreshToken = this.nextRefreshToken(refreshToken);
    const nextHash = this.hashRefreshToken(nextRefreshToken);
    const session =
      (await this.prisma.session.findUnique({
        where: { refreshTokenHash: currentHash },
        include: { user: true },
      })) ?? (await this.findJustRenewed(nextHash));

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.user.isActive ||
      session.user.deletedAt
    ) {
      throw new UnauthorizedException('Session expirée.');
    }

    const rotated = await this.prisma.session.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: currentHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        refreshTokenHash: nextHash,
        lastUsedAt: new Date(),
        ...(metadata.userAgent === undefined
          ? {}
          : { userAgent: metadata.userAgent }),
        ...(metadata.ipAddress === undefined
          ? {}
          : { ipAddress: metadata.ipAddress }),
      },
    });

    if (rotated.count !== 1 && !(await this.findJustRenewed(nextHash))) {
      throw new UnauthorizedException('La session a déjà été renouvelée.');
    }

    return this.createAuthResponse(
      this.users.toProfile(session.user),
      session.id,
      nextRefreshToken,
    );
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    await this.prisma.session.updateMany({
      where: {
        refreshTokenHash: this.hashRefreshToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async verifyAccessToken(token: string): Promise<AuthenticatedContext> {
    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      });
    } catch {
      throw new UnauthorizedException('Jeton d’accès invalide ou expiré.');
    }

    if (payload.type !== 'access' || !payload.sub || !payload.sid) {
      throw new UnauthorizedException('Jeton d’accès invalide.');
    }

    const session = await this.prisma.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!session || !session.user.isActive || session.user.deletedAt) {
      throw new UnauthorizedException(
        'Session révoquée, expirée ou utilisateur inactif.',
      );
    }

    return { user: this.users.toProfile(session.user), sessionId: session.id };
  }

  private async createAuthResponse(
    user: UserProfile,
    sessionId: string,
    refreshToken: string,
  ): Promise<AuthResponse> {
    const accessTokenExpiresIn = this.config.getOrThrow<number>(
      'ACCESS_TOKEN_TTL_SECONDS',
    );
    const refreshTokenExpiresIn = this.config.getOrThrow<number>(
      'REFRESH_TOKEN_TTL_SECONDS',
    );
    const payload: AccessTokenPayload = {
      sub: user.id,
      sid: sessionId,
      jti: randomUUID(),
      type: 'access',
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: accessTokenExpiresIn,
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    return {
      accessToken,
      accessTokenExpiresIn,
      refreshToken,
      refreshTokenExpiresIn,
      user,
    };
  }

  /**
   * Successeur d'un jeton, toujours le même : deux requêtes simultanées traitées
   * par des serveurs différents obtiennent ainsi la même session au lieu que la
   * seconde déconnecte l'utilisateur. Incalculable sans le secret de l'API.
   */
  private nextRefreshToken(token: string): string {
    return createHmac('sha256', this.config.getOrThrow('JWT_ACCESS_SECRET'))
      .update(`refresh:${token}`)
      .digest('base64url');
  }

  private findJustRenewed(nextHash: string) {
    return this.prisma.session.findFirst({
      where: {
        refreshTokenHash: nextHash,
        revokedAt: null,
        lastUsedAt: { gt: new Date(Date.now() - REFRESH_GRACE_MS) },
      },
      include: { user: true },
    });
  }

  private generateRefreshToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}

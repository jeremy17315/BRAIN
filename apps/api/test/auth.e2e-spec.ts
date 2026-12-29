import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import type { User } from '@prisma/client';
import argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { TRUSTED_PROXIES } from '../src/common/trusted-proxies.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const PASSWORD = 'CurrentPassword123';
const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';

describe('Auth et Users (e2e)', () => {
  let app: INestApplication<App>;
  let passwordHash: string;
  let user: User;

  const prisma = {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  beforeAll(async () => {
    passwordHash = await argon2.hash(PASSWORD);
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    const now = new Date();
    user = {
      id: USER_ID,
      email: 'owner@example.com',
      passwordHash,
      firstName: 'Alex',
      lastName: 'Martin',
      avatarUrl: null,
      locale: 'fr-FR',
      timezone: 'UTC',
      isActive: true,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    prisma.user.findUnique.mockResolvedValue(user);
    prisma.user.findFirst.mockResolvedValue(user);
    prisma.user.update.mockImplementation(({ data }) =>
      Promise.resolve({ ...user, ...data }),
    );
    prisma.session.create.mockResolvedValue({ id: SESSION_ID });
    prisma.session.findFirst.mockResolvedValue({
      id: SESSION_ID,
      userId: USER_ID,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user,
    });
    prisma.session.updateMany.mockResolvedValue({ count: 1 });
    prisma.$transaction.mockResolvedValue([]);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    const expressApp =
      moduleFixture.createNestApplication<NestExpressApplication>();
    expressApp.set('trust proxy', TRUSTED_PROXIES);
    app = expressApp;
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  async function login() {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'Owner@Example.com', password: PASSWORD })
      .expect(200);
    return response;
  }

  it('connecte, protège les profils et modifie le mot de passe sans exposer de secret', async () => {
    const loginResponse = await login();
    const { accessToken, refreshToken, user: profile } = loginResponse.body;
    const setCookies = ([] as string[]).concat(
      loginResponse.headers['set-cookie'],
    );

    expect(profile).toMatchObject({ id: USER_ID, email: 'owner@example.com' });
    expect(loginResponse.body).not.toHaveProperty('passwordHash');
    expect(loginResponse.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('brain_access='),
        expect.stringContaining('brain_refresh='),
      ]),
    );
    // Le proxy Next.js doit recevoir le refresh token sur toutes les pages.
    expect(
      setCookies.find((cookie) => cookie.startsWith('brain_refresh=')),
    ).toMatch(/; Path=\/(;|$)/);
    expect(setCookies.join(';')).toContain('HttpOnly');
    expect(setCookies.join(';')).not.toContain('Secure;');
    expect(prisma.session.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: USER_ID,
        refreshTokenHash: expect.not.stringContaining(refreshToken),
      }),
    });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', `brain_access=${accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ id: USER_ID });
        expect(body).not.toHaveProperty('passwordHash');
      });

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ firstName: 'Sam', timezone: 'Europe/Paris' })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          firstName: 'Sam',
          timezone: 'Europe/Paris',
        });
        expect(body).not.toHaveProperty('passwordHash');
      });

    await request(app.getHttpServer())
      .patch('/api/v1/users/me/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'NewPassword123' })
      .expect(204);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('rejette des identifiants invalides avec un message générique', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'owner@example.com', password: 'WrongPassword123' })
      .expect(401)
      .expect(({ body }) => {
        expect(body.message).toBe('Identifiants invalides.');
        expect(JSON.stringify(body)).not.toContain(PASSWORD);
      });
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  function attempt(forwardedFor: string, password: string) {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', forwardedFor)
      .send({ email: 'owner@example.com', password });
  }

  it('limite les essais par visiteur sans bloquer les autres', async () => {
    for (let index = 0; index < 5; index += 1) {
      await attempt('203.0.113.1', 'WrongPassword123').expect(401);
    }
    await attempt('203.0.113.1', PASSWORD).expect(429);

    await attempt('203.0.113.2', PASSWORD).expect(200);
    expect(prisma.session.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ ipAddress: '203.0.113.2' }),
    });
  });

  it('ignore les adresses inventées avant celle ajoutée par le reverse proxy', async () => {
    for (let index = 0; index < 5; index += 1) {
      await attempt(
        `198.51.100.${index}, 203.0.113.1`,
        'WrongPassword123',
      ).expect(401);
    }
    await attempt('198.51.100.99, 203.0.113.1', PASSWORD).expect(429);
  });

  it('effectue la rotation du refresh token et refuse son rejeu', async () => {
    const loginResponse = await login();
    const oldRefreshToken = loginResponse.body.refreshToken as string;
    prisma.session.findUnique.mockReturnValue({
      id: SESSION_ID,
      userId: USER_ID,
      refreshTokenHash: 'stored-hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user,
    });
    prisma.session.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', `brain_refresh=${oldRefreshToken}`)
      .send({})
      .expect(200);
    expect(refreshed.body.refreshToken).not.toBe(oldRefreshToken);
    expect(refreshed.body.accessToken).not.toBe(loginResponse.body.accessToken);

    // Requête simultanée, traitée par un autre serveur : même session.
    const concurrent = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', `brain_refresh=${oldRefreshToken}`)
      .send({})
      .expect(200);
    expect(concurrent.body.refreshToken).toBe(refreshed.body.refreshToken);

    // Délai de grâce écoulé : l'ancien jeton ne vaut plus rien.
    prisma.session.findUnique.mockReturnValue(null);
    prisma.session.findFirst.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', `brain_refresh=${oldRefreshToken}`)
      .send({})
      .expect(401);
    const [graceQuery] = prisma.session.findFirst.mock.lastCall ?? [];
    expect(graceQuery.where).toMatchObject({
      revokedAt: null,
      lastUsedAt: { gt: expect.any(Date) },
    });
  });

  it('refuse un access token dont la session est révoquée', async () => {
    const loginResponse = await login();
    prisma.session.findFirst.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .expect(401);
  });

  it('révoque la session et efface les cookies à la déconnexion', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({ refreshToken: 'opaque-refresh-token' })
      .expect(200)
      .expect(({ body, headers }) => {
        const setCookies = ([] as string[]).concat(headers['set-cookie']);
        expect(body).toEqual({ success: true });
        expect(setCookies.join(';')).toContain('brain_access=;');
        expect(setCookies.join(';')).toContain('brain_refresh=;');
      });
    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: { refreshTokenHash: expect.any(String), revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});

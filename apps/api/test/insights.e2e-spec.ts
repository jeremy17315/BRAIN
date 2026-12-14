import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const user = {
  id: 'owner-id',
  email: 'owner@example.com',
  firstName: 'Alex',
  lastName: null,
  avatarUrl: null,
  locale: 'fr-FR',
  timezone: 'UTC',
  lastLoginAt: null,
  createdAt: '2026-12-12T12:00:00.000Z',
  updatedAt: '2026-12-12T12:00:00.000Z',
};

describe('Dashboard, recherche et activités (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = {
    project: { groupBy: vi.fn(), findMany: vi.fn() },
    task: { groupBy: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    idea: { findMany: vi.fn() },
    note: { findMany: vi.fn() },
    goal: { findMany: vi.fn() },
    resource: { findMany: vi.fn() },
    activity: { create: vi.fn(), findMany: vi.fn() },
  };
  const auth = { verifyAccessToken: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    auth.verifyAccessToken.mockResolvedValue({ user, sessionId: 'session-id' });
    prisma.project.groupBy.mockResolvedValue([]);
    prisma.task.groupBy.mockResolvedValue([]);
    prisma.task.count.mockResolvedValue(0);
    for (const model of [
      prisma.project,
      prisma.task,
      prisma.idea,
      prisma.note,
      prisma.goal,
      prisma.resource,
      prisma.activity,
    ]) {
      model.findMany.mockResolvedValue([]);
    }

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(AuthService)
      .useValue(auth)
      .compile();
    app = moduleFixture.createNestApplication();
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
    if (app) await app.close();
  });

  it('retourne des statistiques réelles à zéro', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect(({ body }) => {
        expect(body.stats.projects).toEqual({
          total: 0,
          inProgress: 0,
          completed: 0,
          onHold: 0,
        });
        expect(body.stats.tasks).toEqual({
          total: 0,
          done: 0,
          overdue: 0,
          today: 0,
        });
        expect(body.upcoming).toEqual([]);
        expect(body.latestIdeas).toEqual([]);
        expect(body.recentActivities).toEqual([]);
      });
  });

  it('retourne une recherche transversale vide sans fabriquer de résultat', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/search?q=brain')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect({ query: 'brain', results: [] });
  });

  it('valide la longueur minimale de la recherche', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/search?q=a')
      .set('Authorization', 'Bearer test')
      .expect(400);
  });

  it('retourne l’historique réel vide', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/activities')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect([]);
  });
});

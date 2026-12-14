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

describe('Idées, projets et catégories (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = {
    category: { findMany: vi.fn(), findFirst: vi.fn() },
    idea: { findFirst: vi.fn(), create: vi.fn() },
    project: { findMany: vi.fn(), count: vi.fn() },
    task: { groupBy: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    activity: { create: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(),
  };
  const auth = { verifyAccessToken: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    auth.verifyAccessToken.mockResolvedValue({ user, sessionId: 'session-id' });
    prisma.category.findMany.mockResolvedValue([]);
    prisma.category.findFirst.mockResolvedValue(null);
    prisma.idea.findFirst.mockResolvedValue(null);
    prisma.project.findMany.mockResolvedValue([]);
    prisma.project.count.mockResolvedValue(0);
    prisma.task.findMany.mockResolvedValue([]);
    prisma.task.count.mockResolvedValue(0);
    prisma.$transaction.mockImplementation(async (operations) =>
      typeof operations === 'function'
        ? operations(prisma)
        : Promise.all(operations),
    );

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
    if (app) {
      await app.close();
    }
  });

  it('protège les nouvelles routes', async () => {
    await request(app.getHttpServer()).get('/api/v1/ideas').expect(401);
    await request(app.getHttpServer()).get('/api/v1/projects').expect(401);
    await request(app.getHttpServer()).get('/api/v1/tasks').expect(401);
    await request(app.getHttpServer()).get('/api/v1/notes').expect(401);
    await request(app.getHttpServer()).get('/api/v1/goals').expect(401);
    await request(app.getHttpServer()).get('/api/v1/archives').expect(401);
  });

  it('retourne les catégories réelles du propriétaire', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/categories')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect([]);
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      where: { userId: 'owner-id', deletedAt: null },
      orderBy: { name: 'asc' },
    });
  });

  it('isole la lecture d’une idée par utilisateur', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/ideas/11111111-1111-4111-8111-111111111111')
      .set('Authorization', 'Bearer test')
      .expect(404);
    expect(prisma.idea.findFirst).toHaveBeenCalledWith({
      where: {
        id: '11111111-1111-4111-8111-111111111111',
        userId: 'owner-id',
        deletedAt: null,
      },
      include: expect.any(Object),
    });
  });

  it('valide la capture rapide avant tout accès à la base', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/ideas')
      .set('Authorization', 'Bearer test')
      .send({ title: '' })
      .expect(400);
  });

  it('crée une idée avec son statut initial et le propriétaire authentifié', async () => {
    const now = new Date('2026-12-12T12:00:00.000Z');
    const id = '11111111-1111-4111-8111-111111111111';
    prisma.idea.create.mockResolvedValue({ id });
    prisma.idea.findFirst.mockResolvedValue({
      id,
      userId: 'owner-id',
      categoryId: null,
      title: 'Idée à étudier',
      description: '',
      notes: '',
      priority: 'MEDIUM',
      status: 'TO_STUDY',
      statusBeforeArchive: null,
      version: 1,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      deletedAt: null,
      category: null,
      tags: [],
      transformedProject: null,
    });

    await request(app.getHttpServer())
      .post('/api/v1/ideas')
      .set('Authorization', 'Bearer test')
      .send({ title: 'Idée à étudier', status: 'TO_STUDY' })
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          id,
          title: 'Idée à étudier',
          status: 'TO_STUDY',
        });
      });
    expect(prisma.idea.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'owner-id', status: 'TO_STUDY' }),
    });
  });

  it('retourne une liste de tâches vide sans donnée fictive', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 });
  });

  it('valide la plage du calendrier avant les requêtes', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/calendar?from=2026-12-14&to=2026-12-12')
      .set('Authorization', 'Bearer test')
      .expect(400);
  });

  it('retourne une liste de projets vide sans fabriquer de progression', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/projects')
      .set('Authorization', 'Bearer test')
      .expect(200)
      .expect({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 });
    expect(prisma.task.groupBy).not.toHaveBeenCalled();
  });
});

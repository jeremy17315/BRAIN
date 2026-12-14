import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Foundation API (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1 expose les informations du service', async () => {
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          name: 'BRAIN API',
          documentation: '/docs',
        });
      });
  });

  it('GET /api/v1/health/live confirme la disponibilité du processus', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'ok', service: 'brain-api' });
      });
  });

  it('GET /api/v1/health/ready confirme la disponibilité de PostgreSQL', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'ok', database: 'up' });
      });
  });

  it('GET /api/v1/users/me refuse un accès sans jeton', async () => {
    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
  });
});

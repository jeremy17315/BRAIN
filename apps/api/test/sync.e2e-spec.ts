import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const USER_ID = '99999999-9999-4999-8999-999999999999';
const EVENT_ID = '11111111-1111-4111-8111-111111111111';
const EVENT_URL = `/api/v1/calendar/events/${EVENT_ID}`;

interface StoredRecord {
  id: string;
  userId: string;
  key: string;
  target: string;
  result: unknown;
  completedAt: Date | null;
  createdAt: Date;
}

/** Événement et clés d'idempotence gardés en mémoire, avec la même unicité qu'en base. */
function fakeDatabase() {
  const event = {
    id: EVENT_ID,
    userId: USER_ID,
    title: 'Réunion',
    description: null,
    location: null,
    project: null,
    category: null,
    startAt: new Date('2026-12-27T10:00:00.000Z'),
    endAt: null,
    allDay: false,
    version: 3,
    createdAt: new Date('2026-12-12T12:00:00.000Z'),
    updatedAt: new Date('2026-12-12T12:00:00.000Z'),
    deletedAt: null as Date | null,
  };
  const records = new Map<string, StoredRecord>();
  const keyOf = (where: { userId_key: { userId: string; key: string } }) =>
    `${where.userId_key.userId}:${where.userId_key.key}`;

  return {
    event,
    records,
    prisma: {
      activity: { create: vi.fn() },
      calendarEvent: {
        findFirst: vi.fn(async () =>
          event.deletedAt ? null : structuredClone(event),
        ),
        update: vi.fn(
          async ({ data }: { data: { title?: string; deletedAt?: Date } }) => {
            if (data.title !== undefined) event.title = data.title;
            if (data.deletedAt) event.deletedAt = data.deletedAt;
            event.version += 1;
            return structuredClone(event);
          },
        ),
      },
      idempotencyRecord: {
        createMany: vi.fn(async ({ data }: { data: StoredRecord[] }) => {
          const [record] = data;
          const id = `${record!.userId}:${record!.key}`;
          if (records.has(id)) return { count: 0 };
          records.set(id, {
            ...record!,
            id,
            result: null,
            completedAt: null,
          });
          return { count: 1 };
        }),
        findUnique: vi.fn(
          async ({ where }) => records.get(keyOf(where)) ?? null,
        ),
        update: vi.fn(async ({ where, data }) => {
          Object.assign(records.get(keyOf(where))!, data);
        }),
        updateMany: vi.fn(),
        deleteMany: vi.fn(async ({ where }) => {
          if (where.key) records.delete(`${where.userId}:${where.key}`);
          return { count: 0 };
        }),
      },
    },
  };
}

describe('Rejeu des modifications hors ligne (e2e)', () => {
  let app: INestApplication<App>;
  let database: ReturnType<typeof fakeDatabase>;

  beforeEach(async () => {
    database = fakeDatabase();
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(database.prisma)
      .overrideProvider(AuthService)
      .useValue({
        verifyAccessToken: vi
          .fn()
          .mockResolvedValue({ user: { id: USER_ID }, sessionId: 'session' }),
      })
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
    await app.close();
  });

  function patch(headers: Record<string, string>, title: unknown = 'Point') {
    return request(app.getHttpServer())
      .patch(EVENT_URL)
      .set('Authorization', 'Bearer test')
      .set(headers)
      .send({ title });
  }

  it('n’applique qu’une fois une modification rejouée', async () => {
    const headers = { 'Idempotency-Key': 'cle-12345', 'If-Match': '3' };
    const first = await patch(headers).expect(200);
    expect(first.body).toMatchObject({ title: 'Point', version: 4 });

    const replay = await patch(headers).expect(200);
    expect(replay.body).toEqual({ id: EVENT_ID, version: 4 });
    expect(database.prisma.calendarEvent.update).toHaveBeenCalledOnce();
  });

  it('rejoue une suppression sans erreur', async () => {
    const remove = () =>
      request(app.getHttpServer())
        .delete(EVENT_URL)
        .set('Authorization', 'Bearer test')
        .set('Idempotency-Key', 'cle-suppression');
    await remove().expect(204);
    await remove().expect(204);
    expect(database.prisma.calendarEvent.update).toHaveBeenCalledOnce();
  });

  it('refuse d’écraser une version plus récente et libère la clé', async () => {
    const response = await patch({
      'Idempotency-Key': 'cle-12345',
      'If-Match': '2',
    }).expect(409);
    expect(response.body).toMatchObject({
      code: 'VERSION_CONFLICT',
      serverVersion: 3,
    });
    expect(database.prisma.calendarEvent.update).not.toHaveBeenCalled();
    expect(database.records.size).toBe(0);

    await patch({ 'Idempotency-Key': 'cle-12345', 'If-Match': '3' }).expect(
      200,
    );
  });

  it('libère la clé d’une modification invalide', async () => {
    await patch({ 'Idempotency-Key': 'cle-12345' }, '').expect(400);
    expect(database.records.size).toBe(0);
  });

  it('refuse les modifications faites avec un autre compte', async () => {
    const response = await patch({
      'Idempotency-Key': 'cle-12345',
      'X-Sync-User': 'autre-compte',
    }).expect(403);
    expect(response.body.code).toBe('SYNC_USER_MISMATCH');
    expect(database.prisma.calendarEvent.update).not.toHaveBeenCalled();
  });

  it('refuse des en-têtes invalides', async () => {
    await patch({ 'Idempotency-Key': 'x' }).expect(400);
    await patch({ 'If-Match': 'abc' }).expect(400);
  });

  it('ne change rien aux requêtes sans en-tête', async () => {
    await patch({}).expect(200);
    await patch({}).expect(200);
    expect(database.event.version).toBe(5);
    expect(database.records.size).toBe(0);
  });
});

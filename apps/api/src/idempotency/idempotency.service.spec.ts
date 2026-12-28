import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service.js';
import { IdempotencyService } from './idempotency.service.js';

describe('IdempotencyService', () => {
  const records = {
    createMany: vi.fn(),
    deleteMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  };
  const service = new IdempotencyService({
    idempotencyRecord: records,
  } as unknown as PrismaService);
  const claim = () => service.claim('user-1', 'cle-12345', 'POST /tasks');

  function existing(overrides: Record<string, unknown>) {
    records.createMany.mockResolvedValue({ count: 0 });
    records.findUnique.mockResolvedValue({
      id: 'record-1',
      target: 'POST /tasks',
      result: null,
      completedAt: null,
      createdAt: new Date(),
      ...overrides,
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    records.createMany.mockResolvedValue({ count: 1 });
  });

  it('réserve une clé inconnue', async () => {
    await expect(claim()).resolves.toEqual({ replayed: false });
  });

  it('rend le premier résultat d’une requête terminée', async () => {
    existing({ completedAt: new Date(), result: { id: 't1', version: 1 } });
    await expect(claim()).resolves.toEqual({
      replayed: true,
      result: { id: 't1', version: 1 },
    });
  });

  it('refuse la même clé pour une autre requête', async () => {
    existing({ target: 'POST /notes', completedAt: new Date() });
    await expect(claim()).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('fait patienter une requête simultanée', async () => {
    existing({});
    await expect(claim()).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(records.updateMany).not.toHaveBeenCalled();
  });

  it('reprend une requête interrompue, une seule fois', async () => {
    existing({ createdAt: new Date(Date.now() - 10 * 60_000) });
    records.updateMany.mockResolvedValueOnce({ count: 1 });
    await expect(claim()).resolves.toEqual({ replayed: false });

    records.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(claim()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('ne conserve que l’identifiant et la version', async () => {
    await service.complete('user-1', 'cle-12345', {
      id: 'n1',
      version: 2,
      content: 'texte privé',
    });
    expect(records.update.mock.calls[0]![0].data.result).toEqual({
      id: 'n1',
      version: 2,
    });

    await service.complete('user-1', 'cle-12345', undefined);
    expect(records.update.mock.calls[1]![0].data.result).toBe(Prisma.DbNull);
  });
});

import { ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('HealthService', () => {
  const prisma = { $queryRaw: vi.fn() };
  let service: HealthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new HealthService(prisma as unknown as PrismaService);
  });

  it('retourne un état de vie sans interroger la base', () => {
    const result = service.getLiveness();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('brain-api');
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('retourne un état disponible lorsque PostgreSQL répond', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    await expect(service.getReadiness()).resolves.toMatchObject({
      status: 'ok',
      database: 'up',
    });
  });

  it('retourne 503 sans exposer les détails lorsque PostgreSQL échoue', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('secret connection details'));

    const promise = service.getReadiness();
    await expect(promise).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(promise).rejects.not.toThrow('secret connection details');
  });
});

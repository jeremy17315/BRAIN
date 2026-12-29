import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import type { EnvironmentVariables } from '../config/environment.js';
import { DiskStorage } from './attachment-storage.js';
import { AttachmentsService } from './attachments.service.js';

const uploadDir = path.resolve('uploads/test-attachments');

describe('AttachmentsService', () => {
  const prisma = {
    note: { findFirst: vi.fn() },
    resource: { findFirst: vi.fn() },
    attachment: { create: vi.fn() },
  };
  const config = {
    getOrThrow: vi.fn((key: string) => {
      if (key === 'UPLOAD_DIR') return uploadDir;
      if (key === 'MAX_ATTACHMENT_SIZE_BYTES') return 1024;
      if (key === 'ATTACHMENT_ALLOWED_MIME_TYPES')
        return 'application/pdf,image/png';
      throw new Error(`Unexpected ${key}`);
    }),
  };
  let service: AttachmentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.note.findFirst.mockResolvedValue({ id: 'note-id' });
    prisma.attachment.create.mockImplementation(({ data }) =>
      Promise.resolve({
        ...data,
        id: 'attachment-id',
        sizeBytes: BigInt(data.sizeBytes),
        createdAt: new Date('2026-12-12T12:00:00.000Z'),
        deletedAt: null,
      }),
    );
    service = new AttachmentsService(
      prisma as unknown as PrismaService,
      config as unknown as ConfigService<EnvironmentVariables>,
      new DiskStorage(config as unknown as ConfigService<EnvironmentVariables>),
    );
  });

  afterEach(async () => {
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('stocke un PDF avec un nom opaque et un checksum', async () => {
    const result = await service.upload('owner-id', { noteId: 'note-id' }, {
      originalname: '../../../document.pdf',
      mimetype: 'application/pdf',
      size: 12,
      buffer: Buffer.from('%PDF-1.7\nBRAIN'),
    } as Express.Multer.File);

    expect(result.fileName).toMatch(/\.pdf$/);
    expect(result.fileName).not.toContain('document');
    expect(result.checksumSha256).toHaveLength(64);
    expect(existsSync(path.join(uploadDir, 'owner-id', result.fileName))).toBe(
      true,
    );
  });

  it('refuse un contenu qui ne correspond pas au type déclaré', async () => {
    await expect(
      service.upload('owner-id', { noteId: 'note-id' }, {
        originalname: 'fake.pdf',
        mimetype: 'application/pdf',
        size: 8,
        buffer: Buffer.from('not a pdf'),
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.attachment.create).not.toHaveBeenCalled();
  });
});

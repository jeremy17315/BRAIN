import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Attachment } from '@brain/shared';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { mapAttachment } from '../common/mappers.js';
import { ActivitiesService } from '../activities/activities.service.js';
import { EnvironmentVariables } from '../config/environment.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UploadAttachmentDto } from './dto/attachment.dto.js';

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<EnvironmentVariables>,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async upload(
    userId: string,
    dto: UploadAttachmentDto,
    file: Express.Multer.File,
  ): Promise<Attachment> {
    if (!file) {
      throw new BadRequestException('Aucun fichier fourni.');
    }
    if (Number(Boolean(dto.noteId)) + Number(Boolean(dto.resourceId)) !== 1) {
      throw new BadRequestException(
        'Associez le fichier à exactement une note ou une ressource.',
      );
    }
    if (dto.noteId) {
      const note = await this.prisma.note.findFirst({
        where: { id: dto.noteId, userId, deletedAt: null },
      });
      if (!note) {
        throw new BadRequestException('Note cible invalide.');
      }
    } else {
      const resource = await this.prisma.resource.findFirst({
        where: { id: dto.resourceId, userId, deletedAt: null },
      });
      if (!resource) {
        throw new BadRequestException('Ressource cible invalide.');
      }
    }

    const allowed = this.config
      .getOrThrow('ATTACHMENT_ALLOWED_MIME_TYPES')
      .split(',')
      .map((mime: string) => mime.trim());
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException(
        `Type de fichier non autorisé : ${file.mimetype}.`,
      );
    }
    if (
      file.size === 0 ||
      file.size > this.config.getOrThrow<number>('MAX_ATTACHMENT_SIZE_BYTES')
    ) {
      throw new BadRequestException(
        'La taille du fichier est invalide ou dépasse la limite configurée.',
      );
    }
    this.assertSignature(file);

    const extension = this.safeExtension(file.originalname);
    const fileName = `${randomUUID()}${extension}`;
    const storageKey = `${userId}/${fileName}`;
    const absolutePath = this.resolveStoragePath(storageKey);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer, { flag: 'wx' });

    try {
      const attachment = await this.prisma.attachment.create({
        data: {
          userId,
          noteId: dto.noteId ?? null,
          resourceId: dto.resourceId ?? null,
          fileName,
          originalName: file.originalname.slice(0, 255),
          mimeType: file.mimetype,
          sizeBytes: file.size,
          storageKey,
          checksumSha256: createHash('sha256')
            .update(file.buffer)
            .digest('hex'),
        },
      });
      await this.activities?.record(
        userId,
        'ATTACHMENT',
        attachment.id,
        'attachment.uploaded',
        {
          title: attachment.originalName,
        },
      );
      return mapAttachment(attachment);
    } catch (error) {
      await unlink(absolutePath).catch(() => undefined);
      throw error;
    }
  }

  async getMetadata(userId: string, id: string): Promise<Attachment> {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!attachment) {
      throw new NotFoundException('Pièce jointe introuvable.');
    }
    return mapAttachment(attachment);
  }

  async open(userId: string, id: string) {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!attachment) {
      throw new NotFoundException('Pièce jointe introuvable.');
    }
    const absolutePath = this.resolveStoragePath(attachment.storageKey);
    if (!existsSync(absolutePath)) {
      throw new NotFoundException('Le fichier est absent du stockage.');
    }
    return { attachment, stream: createReadStream(absolutePath) };
  }

  async remove(userId: string, id: string): Promise<void> {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!attachment) {
      throw new NotFoundException('Pièce jointe introuvable.');
    }
    await this.prisma.attachment.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await unlink(this.resolveStoragePath(attachment.storageKey)).catch(
      () => undefined,
    );
    await this.activities?.record(
      userId,
      'ATTACHMENT',
      id,
      'attachment.deleted',
      {
        title: attachment.originalName,
      },
    );
  }

  async purgeForParent(
    userId: string,
    parent: { noteId?: string; resourceId?: string },
  ): Promise<void> {
    const attachments = await this.prisma.attachment.findMany({
      where: { userId, ...parent },
    });
    for (const attachment of attachments) {
      await unlink(this.resolveStoragePath(attachment.storageKey)).catch(
        () => undefined,
      );
    }
  }

  private resolveStoragePath(storageKey: string): string {
    const root = path.resolve(this.config.getOrThrow('UPLOAD_DIR'));
    const resolved = path.resolve(root, storageKey);
    if (!resolved.startsWith(`${root}${path.sep}`)) {
      throw new BadRequestException('Chemin de stockage invalide.');
    }
    return resolved;
  }

  private safeExtension(originalName: string): string {
    const extension = path.extname(originalName).toLowerCase();
    return /^\.[a-z0-9]{1,10}$/.test(extension) ? extension : '';
  }

  private assertSignature(file: Express.Multer.File): void {
    const buffer = file.buffer;
    const signatures: Record<string, boolean> = {
      'application/pdf': buffer.subarray(0, 4).toString() === '%PDF',
      'image/png': buffer
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      'image/jpeg':
        buffer.length > 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff,
      'image/gif': buffer.subarray(0, 4).toString() === 'GIF8',
      'image/webp':
        buffer.subarray(0, 4).toString() === 'RIFF' &&
        buffer.subarray(8, 12).toString() === 'WEBP',
      'application/zip':
        buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b,
    };
    if (file.mimetype in signatures && !signatures[file.mimetype]) {
      throw new BadRequestException(
        'Le contenu du fichier ne correspond pas à son type déclaré.',
      );
    }
  }
}

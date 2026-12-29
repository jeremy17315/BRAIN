import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BlobNotFoundError, del, get, put } from '@vercel/blob';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { EnvironmentVariables } from '../config/environment.js';

/** Contenu des pièces jointes. Les droits d'accès sont vérifiés par `AttachmentsService`. */
export abstract class AttachmentStorage {
  abstract save(key: string, content: Buffer, mimeType: string): Promise<void>;
  /** `null` si le fichier n'existe plus. */
  abstract open(key: string): Promise<Readable | null>;
  abstract remove(key: string): Promise<void>;
}

@Injectable()
export class DiskStorage extends AttachmentStorage {
  constructor(private readonly config: ConfigService<EnvironmentVariables>) {
    super();
  }

  async save(key: string, content: Buffer): Promise<void> {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content, { flag: 'wx' });
  }

  async open(key: string): Promise<Readable | null> {
    const file = this.resolve(key);
    return existsSync(file) ? createReadStream(file) : null;
  }

  async remove(key: string): Promise<void> {
    await unlink(this.resolve(key));
  }

  private resolve(key: string): string {
    const root = path.resolve(this.config.getOrThrow('UPLOAD_DIR'));
    const resolved = path.resolve(root, key);
    if (!resolved.startsWith(`${root}${path.sep}`)) {
      throw new BadRequestException('Chemin de stockage invalide.');
    }
    return resolved;
  }
}

/** Vercel ne conserve pas les fichiers écrits sur le disque : store Blob privé. */
@Injectable()
export class BlobStorage extends AttachmentStorage {
  async save(key: string, content: Buffer, mimeType: string): Promise<void> {
    await put(key, content, { access: 'private', contentType: mimeType });
  }

  async open(key: string): Promise<Readable | null> {
    try {
      const result = await get(key, { access: 'private' });
      if (!result?.stream) return null;
      return Readable.fromWeb(result.stream as ReadableStream);
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
  }

  async remove(key: string): Promise<void> {
    await del(key);
  }
}

/** Variables ajoutées par Vercel quand un store Blob est relié au projet. */
export function usesBlobStorage(environment = process.env): boolean {
  return Boolean(
    environment.BLOB_STORE_ID || environment.BLOB_READ_WRITE_TOKEN,
  );
}

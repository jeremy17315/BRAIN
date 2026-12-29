import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { AttachmentsController } from './attachments.controller.js';
import { AttachmentsService } from './attachments.service.js';
import {
  AttachmentStorage,
  BlobStorage,
  DiskStorage,
  usesBlobStorage,
} from './attachment-storage.js';

@Module({
  imports: [
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // Les navigateurs envoient les noms de fichiers en UTF-8.
        defParamCharset: 'utf8',
        limits: { fileSize: config.get<number>('MAX_ATTACHMENT_SIZE_BYTES') },
      }),
    }),
  ],
  controllers: [AttachmentsController],
  providers: [
    AttachmentsService,
    {
      provide: AttachmentStorage,
      useClass: usesBlobStorage() ? BlobStorage : DiskStorage,
    },
  ],
  exports: [AttachmentsService],
})
export class AttachmentsModule {}

import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module.js';
import { GoalsModule } from '../goals/goals.module.js';
import { IdeasModule } from '../ideas/ideas.module.js';
import { NotesModule } from '../notes/notes.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ResourcesModule } from '../resources/resources.module.js';
import { ArchivesController } from './archives.controller.js';
import { ArchivesService } from './archives.service.js';

@Module({
  imports: [
    IdeasModule,
    ProjectsModule,
    NotesModule,
    ResourcesModule,
    GoalsModule,
    AttachmentsModule,
  ],
  controllers: [ArchivesController],
  providers: [ArchivesService],
})
export class ArchivesModule {}

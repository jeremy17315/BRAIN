import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ArchiveResponse, ArchiveType } from '@brain/shared';
import { AttachmentsService } from '../attachments/attachments.service.js';
import { GoalsService } from '../goals/goals.service.js';
import { IdeasService } from '../ideas/ideas.service.js';
import { NotesService } from '../notes/notes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { ResourcesService } from '../resources/resources.service.js';

@Injectable()
export class ArchivesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ideas: IdeasService,
    private readonly projects: ProjectsService,
    private readonly notes: NotesService,
    private readonly resources: ResourcesService,
    private readonly goals: GoalsService,
    private readonly attachments: AttachmentsService,
  ) {}

  async findAll(
    userId: string,
    q?: string,
    type?: ArchiveType,
  ): Promise<ArchiveResponse> {
    const [ideas, projects, notes, resources, goals] = await Promise.all([
      !type || type === 'IDEA'
        ? this.ideas.findAll(userId, {
            q,
            status: 'ARCHIVED',
            page: 1,
            pageSize: 100,
          })
        : null,
      !type || type === 'PROJECT'
        ? this.projects.findAll(userId, {
            q,
            status: 'ARCHIVED',
            page: 1,
            pageSize: 100,
          })
        : null,
      !type || type === 'NOTE'
        ? this.notes.findAll(userId, {
            q,
            archived: 'true',
            page: 1,
            pageSize: 100,
          })
        : null,
      !type || type === 'RESOURCE'
        ? this.resources.findAll(userId, {
            q,
            archived: 'true',
            page: 1,
            pageSize: 100,
          })
        : null,
      !type || type === 'GOAL'
        ? this.goals.findAll(userId, {
            q,
            archived: 'true',
            page: 1,
            pageSize: 100,
          })
        : null,
    ]);
    return {
      ideas: ideas?.items ?? [],
      projects: projects?.items ?? [],
      notes: notes?.items ?? [],
      resources: resources?.items ?? [],
      goals: goals?.items ?? [],
    };
  }

  async purge(
    userId: string,
    type: ArchiveType,
    id: string,
    confirmation?: string,
  ): Promise<void> {
    if (confirmation !== 'PERMANENT') {
      throw new BadRequestException(
        'La suppression définitive exige confirm=PERMANENT.',
      );
    }
    switch (type) {
      case 'IDEA':
        await this.assertArchived(userId, 'idea', id);
        await this.prisma.idea.delete({ where: { id } });
        return;
      case 'PROJECT':
        await this.assertArchived(userId, 'project', id);
        await this.prisma.project.delete({ where: { id } });
        return;
      case 'NOTE':
        await this.assertArchived(userId, 'note', id);
        await this.attachments.purgeForParent(userId, { noteId: id });
        await this.prisma.note.delete({ where: { id } });
        return;
      case 'RESOURCE':
        await this.assertArchived(userId, 'resource', id);
        await this.attachments.purgeForParent(userId, { resourceId: id });
        await this.prisma.resource.delete({ where: { id } });
        return;
      case 'GOAL':
        await this.assertArchived(userId, 'goal', id);
        await this.prisma.goal.delete({ where: { id } });
        return;
      default:
        throw new BadRequestException('Type d’archive invalide.');
    }
  }

  private async assertArchived(
    userId: string,
    model: 'idea' | 'project' | 'note' | 'resource' | 'goal',
    id: string,
  ): Promise<void> {
    const where = { id, userId, archivedAt: { not: null } };
    const select = { id: true };
    let record: { id: string } | null;
    switch (model) {
      case 'idea':
        record = await this.prisma.idea.findFirst({ where, select });
        break;
      case 'project':
        record = await this.prisma.project.findFirst({ where, select });
        break;
      case 'note':
        record = await this.prisma.note.findFirst({ where, select });
        break;
      case 'resource':
        record = await this.prisma.resource.findFirst({ where, select });
        break;
      case 'goal':
        record = await this.prisma.goal.findFirst({ where, select });
        break;
    }
    if (!record) {
      throw new NotFoundException('Archive introuvable.');
    }
  }
}

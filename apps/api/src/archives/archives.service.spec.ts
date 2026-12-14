import { BadRequestException } from '@nestjs/common';
import { AttachmentsService } from '../attachments/attachments.service.js';
import { GoalsService } from '../goals/goals.service.js';
import { IdeasService } from '../ideas/ideas.service.js';
import { NotesService } from '../notes/notes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { ResourcesService } from '../resources/resources.service.js';
import { ArchivesService } from './archives.service.js';

describe('ArchivesService', () => {
  const prisma = {
    idea: { delete: vi.fn(), findFirst: vi.fn() },
    project: { delete: vi.fn(), findFirst: vi.fn() },
    note: { delete: vi.fn(), findFirst: vi.fn() },
    resource: { delete: vi.fn(), findFirst: vi.fn() },
    goal: { delete: vi.fn(), findFirst: vi.fn() },
  };
  const attachments = { purgeForParent: vi.fn() };
  let service: ArchivesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ArchivesService(
      prisma as unknown as PrismaService,
      {} as IdeasService,
      {} as ProjectsService,
      {} as NotesService,
      {} as ResourcesService,
      {} as GoalsService,
      attachments as unknown as AttachmentsService,
    );
  });

  it('exige une confirmation explicite avant toute purge', async () => {
    await expect(
      service.purge('owner-id', 'NOTE', 'note-id'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.note.delete).not.toHaveBeenCalled();
  });

  it('supprime les fichiers avant une purge de note confirmée', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'note-id' });

    await service.purge('owner-id', 'NOTE', 'note-id', 'PERMANENT');

    expect(attachments.purgeForParent).toHaveBeenCalledWith('owner-id', {
      noteId: 'note-id',
    });
    expect(prisma.note.delete).toHaveBeenCalledWith({
      where: { id: 'note-id' },
    });
  });
});

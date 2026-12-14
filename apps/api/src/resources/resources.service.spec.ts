import { BadRequestException } from '@nestjs/common';
import { ResourceType } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { ResourcesService } from './resources.service.js';

describe('ResourcesService', () => {
  const prisma = { resource: { create: vi.fn() }, category: {}, project: {} };
  const categories = { assertOwned: vi.fn() };
  const projects = { assertOwned: vi.fn() };
  let service: ResourcesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ResourcesService(
      prisma as unknown as PrismaService,
      categories as unknown as CategoriesService,
      projects as unknown as ProjectsService,
    );
  });

  it('exige une URL pour un lien', async () => {
    await expect(
      service.create('owner-id', { type: ResourceType.LINK, title: 'Lien' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.resource.create).not.toHaveBeenCalled();
  });

  it('exige une URL pour un dépôt GitHub', async () => {
    await expect(
      service.create('owner-id', {
        type: ResourceType.GITHUB_REPOSITORY,
        title: 'Repo',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

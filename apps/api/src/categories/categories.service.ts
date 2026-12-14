import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Category } from '@brain/shared';
import type { Category as CategoryRecord } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import type {
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto/category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly activities?: ActivitiesService,
  ) {}

  async findAll(userId: string): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: { userId, deletedAt: null },
      orderBy: { name: 'asc' },
    });
    return categories.map((category) => this.toResponse(category));
  }

  async assertOwned(
    userId: string,
    categoryId: string | null | undefined,
  ): Promise<void> {
    if (!categoryId) {
      return;
    }
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException('Catégorie invalide ou inaccessible.');
    }
  }

  async create(userId: string, dto: CreateCategoryDto): Promise<Category> {
    await this.assertNameAvailable(userId, dto.name);
    const category = await this.prisma.category.upsert({
      where: { userId_name: { userId, name: dto.name } },
      create: {
        userId,
        name: dto.name,
        color: dto.color ?? null,
        icon: dto.icon ?? null,
      },
      update: {
        deletedAt: null,
        color: dto.color ?? null,
        icon: dto.icon ?? null,
      },
    });
    await this.activities?.record(
      userId,
      'CATEGORY',
      category.id,
      'category.created',
      {
        title: category.name,
      },
    );
    return this.toResponse(category);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<Category> {
    await this.findOwned(userId, id);
    if (dto.name) {
      await this.assertNameAvailable(userId, dto.name, id);
    }
    const category = await this.prisma.category.update({
      where: { id },
      data: dto,
    });
    await this.activities?.record(
      userId,
      'CATEGORY',
      category.id,
      'category.updated',
      {
        title: category.name,
      },
    );
    return this.toResponse(category);
  }

  async remove(userId: string, id: string): Promise<void> {
    const category = await this.findOwned(userId, id);
    await this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.activities?.record(userId, 'CATEGORY', id, 'category.deleted', {
      title: category.name,
    });
  }

  private async findOwned(userId: string, id: string): Promise<CategoryRecord> {
    const category = await this.prisma.category.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!category) {
      throw new NotFoundException('Catégorie introuvable.');
    }
    return category;
  }

  private async assertNameAvailable(
    userId: string,
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.category.findFirst({
      where: {
        userId,
        name: { equals: name, mode: 'insensitive' },
        deletedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Une catégorie porte déjà ce nom.');
    }
  }

  private toResponse(category: CategoryRecord): Category {
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      icon: category.icon,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  }
}

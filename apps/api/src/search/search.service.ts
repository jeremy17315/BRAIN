import { Injectable } from '@nestjs/common';
import type {
  SearchResponse,
  SearchResult,
  SearchableEntityType,
} from '@brain/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SearchQueryDto } from './dto/search.dto.js';

const ALLOWED_TYPES: SearchableEntityType[] = [
  'IDEA',
  'PROJECT',
  'TASK',
  'NOTE',
  'GOAL',
  'RESOURCE',
];

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(userId: string, query: SearchQueryDto): Promise<SearchResponse> {
    const q = query.q.trim();
    const requested = (query.types ?? '')
      .split(',')
      .map((type) => type.trim().toUpperCase())
      .filter((type): type is SearchableEntityType =>
        ALLOWED_TYPES.includes(type as SearchableEntityType),
      );
    const types = requested.length > 0 ? requested : ALLOWED_TYPES;
    if (q.length < 2) {
      return { query: q, results: [] };
    }
    const take = Math.max(2, Math.ceil(query.limit / types.length));
    const searches: Promise<SearchResult[]>[] = [];

    if (types.includes('IDEA')) {
      searches.push(
        this.prisma.idea
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['title', 'description', 'notes'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'IDEA' as const,
              title: record.title,
              excerpt: record.description ?? record.notes,
              status: record.status,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }
    if (types.includes('PROJECT')) {
      searches.push(
        this.prisma.project
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['name', 'description', 'objective'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'PROJECT' as const,
              title: record.name,
              excerpt: record.description ?? record.objective,
              status: record.status,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }
    if (types.includes('TASK')) {
      searches.push(
        this.prisma.task
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['title', 'description'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'TASK' as const,
              title: record.title,
              excerpt: record.description,
              status: record.status,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }
    if (types.includes('NOTE')) {
      searches.push(
        this.prisma.note
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['title', 'content'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'NOTE' as const,
              title: record.title,
              excerpt: record.content,
              status: record.archivedAt ? 'ARCHIVED' : null,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }
    if (types.includes('GOAL')) {
      searches.push(
        this.prisma.goal
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['title', 'description'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'GOAL' as const,
              title: record.title,
              excerpt: record.description,
              status: record.status,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }
    if (types.includes('RESOURCE')) {
      searches.push(
        this.prisma.resource
          .findMany({
            where: {
              userId,
              deletedAt: null,
              OR: ['title', 'description', 'url'].map((field) => ({
                [field]: { contains: q, mode: 'insensitive' },
              })),
            },
            orderBy: { updatedAt: 'desc' },
            take,
          })
          .then((records) =>
            records.map((record) => ({
              id: record.id,
              type: 'RESOURCE' as const,
              title: record.title,
              excerpt: record.description ?? record.url,
              status: record.type,
              updatedAt: record.updatedAt.toISOString(),
            })),
          ),
      );
    }

    const groups = await Promise.all(searches);
    return {
      query: q,
      results: groups
        .flat()
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, query.limit),
    };
  }
}

import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

const now = new Date('2026-12-12T12:00:00.000Z');

function userFixture(passwordHash = 'hash'): User {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'owner@example.com',
    passwordHash,
    firstName: 'Alex',
    lastName: 'Martin',
    avatarUrl: null,
    locale: 'fr-FR',
    timezone: 'UTC',
    isActive: true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

describe('UsersService', () => {
  const prisma = {
    user: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    session: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  let service: UsersService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new UsersService(prisma as unknown as PrismaService);
  });

  it('met à jour uniquement le profil courant et ne expose pas le hash', async () => {
    prisma.user.update.mockResolvedValue(userFixture());

    const result = await service.updateProfile(userFixture().id, {
      firstName: 'Sam',
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: userFixture().id },
      data: { firstName: 'Sam' },
    });
    expect(result.firstName).toBe('Alex');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('refuse un mot de passe actuel incorrect', async () => {
    const passwordHash = await argon2.hash('CurrentPassword123');
    prisma.user.findFirst.mockResolvedValue(userFixture(passwordHash));

    await expect(
      service.changePassword(userFixture().id, 'session-id', {
        currentPassword: 'WrongPassword123',
        newPassword: 'NewPassword123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('refuse de conserver le même mot de passe', async () => {
    const passwordHash = await argon2.hash('CurrentPassword123');
    prisma.user.findFirst.mockResolvedValue(userFixture(passwordHash));

    await expect(
      service.changePassword(userFixture().id, 'session-id', {
        currentPassword: 'CurrentPassword123',
        newPassword: 'CurrentPassword123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('hache le nouveau mot de passe et révoque les autres sessions', async () => {
    const passwordHash = await argon2.hash('CurrentPassword123');
    prisma.user.findFirst.mockResolvedValue(userFixture(passwordHash));
    prisma.user.update.mockResolvedValue(userFixture());
    prisma.session.updateMany.mockResolvedValue({ count: 2 });
    prisma.$transaction.mockResolvedValue([]);

    await service.changePassword(userFixture().id, 'current-session', {
      currentPassword: 'CurrentPassword123',
      newPassword: 'NewPassword123',
    });

    const newHash = prisma.user.update.mock.calls[0]?.[0].data
      .passwordHash as string;
    expect(newHash).not.toBe('NewPassword123');
    expect(newHash).not.toBe(passwordHash);
    await expect(argon2.verify(newHash, 'NewPassword123')).resolves.toBe(true);
    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: {
        userId: userFixture().id,
        id: { not: 'current-session' },
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });
});

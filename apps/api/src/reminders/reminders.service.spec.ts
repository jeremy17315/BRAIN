import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RemindersService } from './reminders.service.js';

describe('RemindersService', () => {
  const prisma = {
    reminder: { create: vi.fn() },
    task: { findFirst: vi.fn() },
    project: { findFirst: vi.fn() },
    calendarEvent: { findFirst: vi.fn() },
  };
  let service: RemindersService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new RemindersService(prisma as unknown as PrismaService);
  });

  it('exige exactement une cible', async () => {
    await expect(
      service.create('owner-id', {
        title: 'Rappel',
        remindAt: '2026-12-13T10:00:00Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.reminder.create).not.toHaveBeenCalled();
  });

  it('vérifie que la tâche cible appartient à l’utilisateur', async () => {
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(
      service.create('owner-id', {
        title: 'Rappel',
        remindAt: '2026-12-13T10:00:00Z',
        taskId: 'task-id',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.task.findFirst).toHaveBeenCalledWith({
      where: { id: 'task-id', userId: 'owner-id', deletedAt: null },
    });
  });
});

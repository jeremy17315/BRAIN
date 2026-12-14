import { BadRequestException } from '@nestjs/common';

export function assertCoherentDates(
  startDate: string | Date | null | undefined,
  deadline: string | Date | null | undefined,
): void {
  if (
    startDate &&
    deadline &&
    new Date(deadline).getTime() < new Date(startDate).getTime()
  ) {
    throw new BadRequestException(
      'La date limite doit être postérieure ou égale à la date de début.',
    );
  }
}

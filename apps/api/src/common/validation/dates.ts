import { BadRequestException } from '@nestjs/common';

/** Prisma refuse les dates sans heure : `undefined` laisse le champ inchangé, `null` l'efface. */
export function toDateUpdate(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  return value ? new Date(value) : null;
}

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

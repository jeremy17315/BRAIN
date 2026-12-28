import { ConflictException, HttpStatus } from '@nestjs/common';
import { VERSION_CONFLICT_CODE } from '@brain/shared';

/**
 * La ressource a changé depuis la version connue du client.
 * `serverVersion` vaut `null` si la modification concurrente a eu lieu pendant
 * la requête : le client réessaie alors pour connaître la version à jour.
 */
export class VersionConflictException extends ConflictException {
  constructor(serverVersion: number | null) {
    super({
      statusCode: HttpStatus.CONFLICT,
      error: 'Conflict',
      code: VERSION_CONFLICT_CODE,
      message: 'Cet élément a été modifié ailleurs entre-temps.',
      serverVersion,
    });
  }
}

export function assertVersion(
  current: number,
  expected: number | undefined,
): void {
  if (expected !== undefined && current !== expected) {
    throw new VersionConflictException(current);
  }
}

/**
 * Condition à joindre au `where` de la mise à jour. Sans elle, une écriture
 * survenue juste après `assertVersion` serait écrasée.
 */
export function versionFilter(expected: number | undefined): {
  version?: number;
} {
  return expected === undefined ? {} : { version: expected };
}

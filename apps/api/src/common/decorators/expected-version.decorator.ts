import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

/** Lit `If-Match: 3` ou `If-Match: "3"`. Sans en-tête, aucune version n'est exigée. */
export function parseExpectedVersion(
  header: string | undefined,
): number | undefined {
  if (header === undefined || header.trim() === '*') {
    return undefined;
  }
  const match = /^(?:W\/)?"?(\d{1,9})"?$/.exec(header.trim());
  if (!match) {
    throw new BadRequestException("L'en-tête If-Match est invalide.");
  }
  return Number(match[1]);
}

export const ExpectedVersion = createParamDecorator(
  (_data: unknown, context: ExecutionContext): number | undefined =>
    parseExpectedVersion(
      context.switchToHttp().getRequest<Request>().header('if-match'),
    ),
);

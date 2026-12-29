import { ForbiddenException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { NextFunction, Request, Response } from 'express';

export const WEB_SECRET_HEADER = 'x-brain-web-secret';
export const CLIENT_IP_HEADER = 'x-brain-client-ip';

function sameSecret(received: string | undefined, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(received ?? ''), digest(expected));
}

/**
 * Hébergement où l'API a une adresse publique (Vercel) : seul le serveur Web,
 * qui connaît `secret`, peut l'appeler. L'hébergeur y remplace
 * `X-Forwarded-For` : l'adresse du visiteur arrive dans un en-tête dédié, cru
 * uniquement parce que le secret est vérifié.
 */
export function trustedWebOnly(secret: string) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (!sameSecret(request.get(WEB_SECRET_HEADER), secret)) {
      next(new ForbiddenException('Accès direct à l’API refusé.'));
      return;
    }
    const clientIp = request.get(CLIENT_IP_HEADER) ?? '';
    if (isIP(clientIp)) {
      Object.defineProperty(request, 'ip', { value: clientIp });
    }
    next();
  };
}

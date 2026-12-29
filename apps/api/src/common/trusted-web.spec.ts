import { ForbiddenException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { trustedWebOnly } from './trusted-web.js';

const secret = 'un-secret-de-test-de-plus-de-32-caracteres';

function call(headers: Record<string, string>) {
  const request = {
    ip: '10.0.0.1',
    get: (name: string) => headers[name],
  } as unknown as Request;
  const next = vi.fn();
  trustedWebOnly(secret)(request, {} as Response, next);
  return { ip: request.ip, error: next.mock.calls[0]?.[0] };
}

describe('trustedWebOnly', () => {
  it('refuse un appel sans le bon secret', () => {
    expect(call({}).error).toBeInstanceOf(ForbiddenException);
    const forged = call({
      'x-brain-web-secret': 'faux',
      'x-brain-client-ip': '203.0.113.7',
    });
    expect(forged.error).toBeInstanceOf(ForbiddenException);
    expect(forged.ip).toBe('10.0.0.1');
  });

  it('utilise l’adresse du visiteur transmise par le serveur Web', () => {
    const result = call({
      'x-brain-web-secret': secret,
      'x-brain-client-ip': '203.0.113.7',
    });
    expect(result).toEqual({ ip: '203.0.113.7', error: undefined });
  });

  it('ignore une adresse invalide', () => {
    const result = call({
      'x-brain-web-secret': secret,
      'x-brain-client-ip': 'inconnue',
    });
    expect(result.ip).toBe('10.0.0.1');
  });
});

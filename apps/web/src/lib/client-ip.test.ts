import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientIpHeaders } from './client-ip';

const incoming = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' });

describe('clientIpHeaders', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('transmet la chaîne du reverse proxy sans secret configuré', () => {
    vi.stubEnv('API_WEB_SECRET', '');
    expect(clientIpHeaders(incoming)).toEqual({ 'X-Forwarded-For': '203.0.113.7, 10.0.0.1' });
  });

  it('prouve son identité à l’API et lui donne l’adresse du visiteur', () => {
    vi.stubEnv('API_WEB_SECRET', 'secret-partage');
    expect(clientIpHeaders(incoming)).toMatchObject({
      'X-Brain-Web-Secret': 'secret-partage',
      'X-Brain-Client-Ip': '203.0.113.7',
    });
  });
});

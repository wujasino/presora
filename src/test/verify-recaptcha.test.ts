import { afterEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../../netlify/functions/verify-recaptcha.js';

describe('verify-recaptcha function', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('rejects unsupported methods and missing tokens', async () => {
    vi.stubEnv('RECAPTCHA_SECRET_KEY', 'test-secret');

    expect((await handler({ httpMethod: 'GET' })).statusCode).toBe(405);
    const response = await handler({ httpMethod: 'POST', body: '{}' });
    expect(JSON.parse(response.body)).toEqual({ ok: false });
  });

  it('verifies tokens and rejects action mismatches', async () => {
    vi.stubEnv('RECAPTCHA_SECRET_KEY', 'test-secret');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      json: async () => ({ success: true, score: 0.9, action: 'contact' }),
    }));

    const response = await handler({
      httpMethod: 'POST',
      body: JSON.stringify({ token: 'test-token', action: 'register' }),
    });

    expect(JSON.parse(response.body)).toEqual({ ok: false });
  });
});

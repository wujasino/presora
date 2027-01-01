import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const post = async (body: object) => {
  const { handler } = await import('../../netlify/functions/send-reset-otp.js');
  return handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify(body) });
};

describe('send-reset-otp body size limit', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'test-key');
  });
  afterEach(() => vi.unstubAllEnvs());

  // The invalid email stops the handler right after the size check.
  it('accepts a body carrying a real-sized reCAPTCHA token', async () => {
    const res = await post({ email: 'invalid', recaptchaToken: 'x'.repeat(2400) });
    expect(JSON.parse(res.body).error).toBe('Invalid email');
  });

  it('still rejects an oversized body', async () => {
    const res = await post({ email: 'invalid', recaptchaToken: 'x'.repeat(9000) });
    expect(JSON.parse(res.body).error).toBe('Payload too large');
  });
});

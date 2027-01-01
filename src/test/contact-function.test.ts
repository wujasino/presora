import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('contact function', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllEnvs());

  // createClient() runs at import time and throws without a URL or key, which
  // takes the whole function down with a 502 before the handler ever runs.
  it('starts when only the fallback Supabase env vars are set', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-key');

    const { handler } = await import('../../netlify/functions/contact.js');
    const res = await handler({ httpMethod: 'OPTIONS', headers: {} });

    expect(res.statusCode).toBe(204);
  });
});

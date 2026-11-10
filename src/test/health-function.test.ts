import { afterEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../../netlify/functions/health.js';

describe('health function', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('checks Supabase with the public API key and returns live status', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-anon-key');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    const response = await handler({
      httpMethod: 'GET',
      headers: { origin: 'https://presora.app' },
    });

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toMatchObject({
      status: 'operational',
      checks: {
        app: { status: 'operational' },
        database: { status: 'operational' },
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/auth/v1/health',
      expect.objectContaining({
        headers: { apikey: 'public-anon-key' },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('reports the database down when Supabase configuration is missing', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_ANON_KEY', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const response = await handler({ httpMethod: 'GET', headers: {} });

    expect(JSON.parse(response.body).checks.database).toEqual({
      status: 'down',
      latencyMs: null,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('handles preflight and rejects unsupported methods', async () => {
    const preflight = await handler({ httpMethod: 'OPTIONS', headers: {} });
    const unsupported = await handler({ httpMethod: 'POST', headers: {} });

    expect(preflight.statusCode).toBe(204);
    expect(unsupported.statusCode).toBe(405);
  });
});

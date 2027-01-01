import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('contact function', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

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

  const submit = async (dbStatus: number) => {
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'test-key');
    vi.stubEnv('RESEND_API_KEY', 'test-resend-key');
    vi.stubEnv('RECAPTCHA_SECRET_KEY', '');
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      urls.push(url);
      if (!url.includes('/rest/v1/contact_messages')) return new Response('{}', { status: 200 });
      return new Response(dbStatus === 201 ? null : JSON.stringify({ message: 'denied' }), { status: dbStatus });
    }));

    const { handler } = await import('../../netlify/functions/contact.js');
    const res = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ name: 'Test User', email: 'test@example.com', message: 'A long enough message' }),
    });
    return { res, urls };
  };

  it('reports success when the message is saved', async () => {
    const { res, urls } = await submit(201);
    expect(urls.some(u => u.includes('/rest/v1/contact_messages'))).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ success: true });
  });

  it('reports an error when saving fails, and still sends the email copy', async () => {
    const { res, urls } = await submit(403);
    expect(res.statusCode).toBe(500);
    expect(JSON.parse(res.body).error).toBeTruthy();
    expect(urls).toContain('https://api.resend.com/emails');
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ from: vi.fn(), upsert: vi.fn(), update: vi.fn(), eq: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: m.from }) }));

const mails: { to: string; html: string }[] = [];

const signUpAndGetLink = async () => {
  const { handler } = await import('../../netlify/functions/capture-guest-user.js');
  const res = await handler({
    httpMethod: 'POST',
    headers: {},
    body: JSON.stringify({ email: 'Guest+1@example.com', brand_name: 'Acme' }),
  });
  expect(res.statusCode).toBe(200);
  expect(mails).toHaveLength(1);
  const href = mails[0].html.match(/href="([^"]*unsubscribe[^"]*)"/i)?.[1] ?? '';
  return new URL(href.replace(/&amp;/g, '&'));
};
const open = async (query: Record<string, string>) => {
  const { handler } = await import('../../netlify/functions/unsubscribe-guest-user.js');
  return handler({ httpMethod: 'GET', queryStringParameters: query });
};

describe('guest welcome email unsubscribe link', () => {
  beforeEach(() => {
    vi.resetModules();
    mails.length = 0;
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'test-key');
    vi.stubEnv('GUEST_USER_UNSUBSCRIBE_SECRET', 'guest-secret');
    vi.stubEnv('RESEND_API_KEY', 'test-resend');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    m.upsert.mockReset().mockResolvedValue({ error: null });
    m.eq.mockReset().mockResolvedValue({ error: null });
    m.update.mockReset().mockReturnValue({ eq: m.eq });
    m.from.mockReset().mockReturnValue({ upsert: m.upsert, update: m.update });
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (String(url).includes('api.resend.com')) mails.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('removes the guest from the guest list', async () => {
    const link = await signUpAndGetLink();
    expect(link.pathname).toBe('/.netlify/functions/unsubscribe-guest-user');

    m.from.mockClear();
    const res = await open(Object.fromEntries(link.searchParams));
    expect(res.body).toContain('Wypisano');
    expect(m.from.mock.calls).toEqual([['guest_users']]);
    expect(m.update).toHaveBeenCalledWith({ unsubscribed_at: expect.any(String) });
    expect(m.eq).toHaveBeenCalledWith('email', 'guest+1@example.com');
  });

  it('rejects a link with a changed address', async () => {
    const link = await signUpAndGetLink();
    await open({ email: 'someone@example.com', sig: link.searchParams.get('sig') ?? '' });
    expect(m.update).not.toHaveBeenCalled();
  });
});

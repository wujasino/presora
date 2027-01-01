import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ getUser: vi.fn(), insert: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: m.getUser }, from: () => ({ insert: m.insert }) }),
}));

type Mail = { to: string[]; text: string };
const mails: Mail[] = [];
const valid = { service: 'Solo', contractDate: '2026-12-30' };
const post = async (body: object, headers: Record<string, string> = { authorization: 'Bearer t' }) => {
  const { handler } = await import('../../netlify/functions/withdrawal.js');
  const res = await handler({ httpMethod: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.statusCode, body: JSON.parse(res.body) };
};

describe('withdrawal function', () => {
  beforeEach(() => {
    vi.resetModules();
    mails.length = 0;
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'test-key');
    vi.stubEnv('RESEND_API_KEY', 'test-resend');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    m.getUser.mockReset().mockResolvedValue({ data: { user: { id: 'u1', email: 'consumer@example.com' } }, error: null });
    m.insert.mockReset().mockResolvedValue({ error: null });
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      mails.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('saves the declaration and emails a copy to the signed-in address, without reCAPTCHA', async () => {
    const res = await post({ ...valid, email: 'attacker@example.com' });
    expect(res).toEqual({ status: 200, body: { success: true, confirmationSent: true } });
    const saved = m.insert.mock.calls[0][0];
    expect(saved.email).toBe('consumer@example.com');
    for (const part of ['Solo', '2026-12-30', 'consumer@example.com']) expect(saved.message).toContain(part);
    expect(mails.flatMap(x => x.to).sort()).toEqual(['consumer@example.com', 'contact.presora@gmail.com']);
    expect(mails.every(x => x.text.includes(saved.message))).toBe(true);
  });

  it('reports when the copy could not be emailed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
    expect(await post(valid)).toEqual({ status: 200, body: { success: true, confirmationSent: false } });
  });

  it('returns an error and sends nothing when saving fails', async () => {
    m.insert.mockResolvedValue({ error: { message: 'denied' } });
    expect((await post(valid)).status).toBe(500);
    expect(mails).toHaveLength(0);
  });

  it('rejects missing or invalid sessions', async () => {
    expect((await post(valid, {})).status).toBe(401);
    m.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'bad jwt' } });
    expect((await post(valid)).status).toBe(401);
    expect(m.insert).not.toHaveBeenCalled();
  });

  it('rejects an empty service and impossible dates', async () => {
    expect((await post({ ...valid, service: ' ' })).status).toBe(400);
    for (const contractDate of ['2026-02-30', '30.12.2026', undefined]) expect((await post({ ...valid, contractDate })).status).toBe(400);
  });

  it('limits repeated submissions', async () => {
    for (let i = 0; i < 5; i++) expect((await post(valid)).status).toBe(200);
    expect((await post(valid)).status).toBe(429);
  });
});

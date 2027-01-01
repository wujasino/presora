import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index.js';

const env = { ASSETS: { fetch: vi.fn(async () => new Response('page')) } };
const upstream = vi.fn(async (_request: Request) => new Response('ok'));

beforeEach(() => {
  upstream.mockClear();
  vi.stubGlobal('fetch', upstream);
});
afterEach(() => vi.unstubAllGlobals());

describe.each(['www.presora.app', 'presora.app'])('Worker on %s', (host) => {
  it.each([
    ['/.netlify/functions/contact?x=1', 'https://presora-app.netlify.app/.netlify/functions/contact?x=1'],
    ['/api/v1/analyze', 'https://presora-app.netlify.app/.netlify/functions/api-analyze'],
    ['/api/v1/analyses', 'https://presora-app.netlify.app/.netlify/functions/api-analyses'],
    ['/auth/callback?code=1', 'https://wxwdymchrmhxeiccznzg.supabase.co/auth/v1/callback?code=1'],
  ])('proxies %s without redirecting', async (path, target) => {
    const response = await worker.fetch(new Request(`https://${host}${path}`, { method: 'POST' }), env);
    expect(response.status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(1);
    const sent = upstream.mock.calls[0][0];
    expect(sent.url).toBe(target);
    expect(sent.method).toBe('POST');
  });

  it('accepts section tracking without redirecting', async () => {
    const response = await worker.fetch(new Request(`https://${host}/api/track`, { method: 'POST', body: '{}' }), env);
    expect(response.status).toBe(204);
  });
});

it.each(['/', '/pricing?utm_source=email', '/dashboard?a=1', '/auth/google/callback?code=1&state=2'])(
  'redirects the www page %s to the apex domain',
  async (path) => {
    const response = await worker.fetch(new Request(`https://www.presora.app${path}`), env);
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(`https://presora.app${path}`);
  },
);

it('keeps the stricter security headers set on static files', async () => {
  env.ASSETS.fetch.mockResolvedValueOnce(new Response('page', { headers: { 'X-Frame-Options': 'DENY' } }));
  const response = await worker.fetch(new Request('https://presora.app/'), env);
  expect(response.status).toBe(200);
  expect(response.headers.get('X-Frame-Options')).toBe('DENY');
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
});

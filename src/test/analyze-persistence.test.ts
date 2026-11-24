import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ scan: vi.fn(), save: vi.fn(), saveResult: vi.fn(), guestLimit: vi.fn(), reserve: vi.fn(), release: vi.fn(), webhook: vi.fn(), lifecycle: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'user-1', email: 'test@example.com' } } }) },
  rpc: (...args: unknown[]) => m.guestLimit(...args),
  from: (table: string) => {
    if (table === 'profiles') return { select: () => ({ eq: () => ({ single: async () => ({
      data: { plan: 'free', analyses_this_month: 0, analyses_reset_at: new Date().toISOString() }, error: null,
    }) }) }) };
    return { insert: (row: unknown) => { m.save(row); return { select: () => ({ single: m.saveResult }) }; } };
  },
}) }));
vi.mock('../../netlify/functions/_lib/runScan.js', () => ({
  OPENROUTER_MODELS: [{ id: 'test-model', label: 'Test', tier: 0 }],
  SCAN_QUESTION_SET_VERSION: 'test',
  runBrandScan: m.scan,
  summariseFailures: vi.fn(),
}));
vi.mock('../../netlify/functions/_lib/scanGuard.js', () => ({ reserveScan: m.reserve, releaseScan: m.release }));
vi.mock('../../netlify/functions/_lib/appSettings.js', () => ({
  getScanSettings: vi.fn().mockResolvedValue({ enabled: true }), recordScanOutcome: vi.fn().mockResolvedValue({}),
  recordScanRun: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../netlify/functions/_lib/webhookDelivery.js', () => ({ fireWebhooksForEvent: m.webhook }));
vi.mock('../../netlify/functions/_lib/resendLifecycle.js', () => ({ queueAnalysisLifecycle: m.lifecycle }));

describe('authenticated manual scan persistence', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'placeholder');
    m.scan.mockReset().mockResolvedValue({ trustScore: 70, authority: 70, sentiment: 70, recency: 70, mentions: 70, accuracy: 70, sources: [{ model: 'Test', score: 70 }] });
    m.save.mockReset();
    m.saveResult.mockReset().mockResolvedValue({ data: { id: 'saved-1', created_at: '2026-10-21T10:00:00Z' }, error: null });
    m.guestLimit.mockReset().mockResolvedValue({ data: 1, error: null });
    m.reserve.mockReset().mockResolvedValue({ token: 'lease-1' });
    m.release.mockReset().mockResolvedValue(undefined);
    m.webhook.mockReset().mockResolvedValue(undefined);
    m.lifecycle.mockReset().mockResolvedValue(undefined);
  });
  async function runGuest() {
    const { handler } = await import('../../netlify/functions/analyze.js');
    return handler({
      httpMethod: 'POST',
      headers: { 'x-nf-client-connection-ip': '203.0.113.42' },
      body: JSON.stringify({ url: 'Presora', models: ['test-model'] }),
    });
  }
  async function run() {
    const { handler } = await import('../../netlify/functions/analyze.js');
    return handler({ httpMethod: 'POST', headers: { authorization: 'Bearer valid' }, body: JSON.stringify({ url: 'Presora' }) });
  }
  it('saves and charges the scan on the server before returning its real id', async () => {
    const response = await run();
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body).id).toBe('saved-1');
    expect(m.save).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'user-1', brand_name: 'Presora', trust_score: 70 }));
    expect(m.release).toHaveBeenCalledWith(expect.anything(), 'user-1', 'lease-1');
  });
  it('does not call a provider when another scan owns the reservation', async () => {
    m.reserve.mockResolvedValue({ statusCode: 429, body: { error: 'Scan already running' } });
    expect((await run()).statusCode).toBe(429);
    expect(m.scan).not.toHaveBeenCalled();
  });
  it('releases the lease when a provider fails', async () => {
    m.scan.mockRejectedValue(new Error('provider unavailable'));
    expect((await run()).statusCode).toBe(500);
    expect(m.release).toHaveBeenCalled();
    expect(m.save).not.toHaveBeenCalled();
  });
  it('does not publish success when saving fails', async () => {
    m.saveResult.mockResolvedValue({ data: null, error: { message: 'database unavailable' } });
    expect((await run()).statusCode).toBe(500);
    expect(m.lifecycle).not.toHaveBeenCalled();
    expect(m.release).toHaveBeenCalled();
  });
  it('runs a real scan for a guest without persisting it to an account', async () => {
    const response = await runGuest();
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual(expect.objectContaining({ trustScore: 70 }));
    expect(m.guestLimit).toHaveBeenCalledWith('increment_guest_limit', { p_ip: '203.0.113.42' });
    expect(m.scan).toHaveBeenCalledWith(expect.objectContaining({ target: 'Presora', userId: null }));
    expect(m.save).not.toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { runBrandScan } = vi.hoisted(() => ({
  runBrandScan: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: {
              plan: 'free',
              analyses_this_month: 3,
              analyses_reset_at: '2026-10-01T00:00:00.000Z',
            },
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

vi.mock('../../netlify/functions/_lib/runScan.js', () => ({
  OPENROUTER_MODELS: [{ id: 'test-model', label: 'Test', tier: 0 }],
  runBrandScan,
  summariseFailures: vi.fn(),
}));

vi.mock('../../netlify/functions/_lib/apiKeyAuth.js', () => ({
  verifyApiKey: vi.fn().mockResolvedValue({ keyId: 'key-1', userId: 'user-1' }),
  checkRateLimitAndLog: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../netlify/functions/_lib/webhookDelivery.js', () => ({
  fireWebhooksForEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../netlify/functions/_lib/appSettings.js', () => ({
  getScanSettings: vi.fn().mockResolvedValue({ enabled: true, openrouterEnabled: true }),
}));

vi.mock('../../netlify/functions/_lib/resendLifecycle.js', () => ({
  queueAnalysisLifecycle: vi.fn().mockResolvedValue({ queued: true }),
}));

describe('api-analyze monthly limit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-21T10:00:00.000Z'));
    vi.resetModules();
    runBrandScan.mockReset();
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'service-role-placeholder');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects an exhausted plan before calling any AI provider', async () => {
    const { handler } = await import('../../netlify/functions/api-analyze.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer bb_live_test' },
      body: JSON.stringify({ brand: 'Presora' }),
    });

    expect(response.statusCode).toBe(429);
    expect(JSON.parse(response.body)).toMatchObject({
      analysisLimitReached: true,
      limit: 3,
      used: 3,
    });
    expect(runBrandScan).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from 'vitest';
import { hasPlanFeature } from '../../shared/planEntitlements.js';
import { verifyApiKey } from '../../netlify/functions/_lib/apiKeyAuth.js';

const createAdmin = (plan: string, profileError: { message: string } | null = null) => ({
  from: (table: string) => {
    const result = table === 'api_keys'
      ? { data: { id: 'key-id', user_id: 'user-id', revoked_at: null, active: true }, error: null }
      : { data: { plan }, error: profileError };
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => result,
    };
    return query;
  },
});

describe('plan entitlements', () => {
  it('allows profile photos on paid plans but not Free or unknown plans', () => {
    for (const plan of ['Starter', 'Solo', 'Growth', 'Business', 'Enterprise', 'Agency']) {
      expect(hasPlanFeature(plan, 'profilePhoto')).toBe(true);
    }

    expect(hasPlanFeature('Free', 'profilePhoto')).toBe(false);
    expect(hasPlanFeature('unknown', 'profilePhoto')).toBe(false);
  });

  it('unlocks features at their advertised tier', () => {
    expect(hasPlanFeature('Starter', 'brandKnowledge')).toBe(false);
    expect(hasPlanFeature('Solo', 'brandKnowledge')).toBe(true);
    expect(hasPlanFeature('Solo', 'competitorComparison')).toBe(false);
    expect(hasPlanFeature('Business', 'competitorComparison')).toBe(true);
    expect(hasPlanFeature('Business', 'apiAccess')).toBe(true);
    expect(hasPlanFeature('Business', 'clientBranding')).toBe(false);
    expect(hasPlanFeature('Agency', 'clientBranding')).toBe(true);
    expect(hasPlanFeature('Business', 'scheduledMonitoring')).toBe(false);
    expect(hasPlanFeature('Agency', 'scheduledMonitoring')).toBe(true);
  });

  it('keeps webhooks unavailable on every plan for now', () => {
    for (const plan of ['Free', 'Starter', 'Solo', 'Business', 'Agency']) {
      expect(hasPlanFeature(plan, 'webhooks')).toBe(false);
    }
  });

  it('blocks public API keys when the account plan does not include API access', async () => {
    await expect(verifyApiKey(createAdmin('free'), 'Bearer bb_live_test')).resolves.toMatchObject({
      accessDenied: true,
      statusCode: 403,
    });
    await expect(verifyApiKey(createAdmin('growth'), 'Bearer bb_live_test')).resolves.toEqual({
      userId: 'user-id',
      keyId: 'key-id',
    });
  });

  it('fails closed when the plan lookup fails', async () => {
    await expect(verifyApiKey(createAdmin('growth', { message: 'database unavailable' }), 'Bearer bb_live_test'))
      .resolves.toMatchObject({ accessDenied: true, statusCode: 503 });
  });
});

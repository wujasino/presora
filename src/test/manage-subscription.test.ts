import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getUser, getProfile, retrieveSubscription, updateSubscription, updateProfile } = vi.hoisted(() => ({
  getUser: vi.fn(),
  getProfile: vi.fn(),
  retrieveSubscription: vi.fn(),
  updateSubscription: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock('stripe', () => ({
  default: class Stripe {
    subscriptions = {
      retrieve: retrieveSubscription,
      update: updateSubscription,
    };
  },
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: getProfile,
        }),
      }),
      update: (fields: unknown) => ({
        eq: async () => {
          updateProfile(fields);
          return { error: null };
        },
      }),
    }),
  }),
}));

describe('manage-subscription', () => {
  beforeEach(() => {
    vi.resetModules();
    getUser.mockReset().mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    });
    getProfile.mockReset().mockResolvedValue({
      data: { stripe_subscription_id: 'sub-1' },
      error: null,
    });
    retrieveSubscription.mockReset().mockResolvedValue({
      id: 'sub-1',
      metadata: { userId: 'user-1' },
    });
    updateSubscription.mockReset().mockResolvedValue({
      id: 'sub-1',
      status: 'active',
      cancel_at_period_end: true,
      current_period_end: 1792531200,
      pause_collection: null,
    });
    updateProfile.mockReset();
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_placeholder');
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'service-role-placeholder');
  });

  it('schedules cancellation at the end of the paid period', async () => {
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: JSON.stringify({ action: 'cancel' }),
    });

    expect(response.statusCode).toBe(200);
    expect(updateSubscription).toHaveBeenCalledWith('sub-1', { cancel_at_period_end: true });
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({
      cancel_at_period_end: true,
      subscription_status: 'canceled',
    }));
  });

  it('rejects a subscription that belongs to another account', async () => {
    retrieveSubscription.mockResolvedValue({
      id: 'sub-1',
      metadata: { userId: 'other-user' },
    });
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: JSON.stringify({ action: 'cancel' }),
    });

    expect(response.statusCode).toBe(403);
    expect(updateSubscription).not.toHaveBeenCalled();
  });

  it('surfaces Stripe update failure without claiming success', async () => {
    updateSubscription.mockRejectedValue(new Error('Stripe unavailable'));
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: JSON.stringify({ action: 'cancel' }),
    });

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toMatchObject({ error: 'Could not update your subscription. Please try again.' });
  });
});

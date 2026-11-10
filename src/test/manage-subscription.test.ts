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

  it.each(['trialing', 'past_due', 'paused', 'unpaid', 'incomplete'])('allows cancellation for a %s subscription', async (status) => {
    retrieveSubscription.mockResolvedValue({ id: 'sub-1', status, metadata: { userId: 'user-1' } });
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    const response = await handler({ httpMethod: 'POST', headers: { Authorization: 'Bearer valid-token' }, body: '{"action":"cancel"}' });
    expect(response.statusCode).toBe(200);
    expect(updateSubscription).toHaveBeenCalledWith('sub-1', { cancel_at_period_end: true });
  });

  it('returns success for a subscription that already ended without mutating Stripe', async () => {
    retrieveSubscription.mockResolvedValue({ id: 'sub-1', status: 'canceled', metadata: { userId: 'user-1' } });
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    expect((await handler({ httpMethod: 'POST', headers: { authorization: 'Bearer valid-token' }, body: '{"action":"cancel"}' })).statusCode).toBe(200);
    expect(updateSubscription).not.toHaveBeenCalled();
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ subscription_status: 'inactive' }));
  });

  it('persists the period end and scheduled cancellation even while payment collection is paused', async () => {
    updateSubscription.mockResolvedValue({ id: 'sub-1', status: 'active', cancel_at_period_end: true,
      pause_collection: { behavior: 'void' }, items: { data: [{ current_period_end: 1800000000 }] } });
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    const response = await handler({ httpMethod: 'POST', headers: { authorization: 'Bearer valid-token' }, body: '{"action":"cancel"}' });
    expect(JSON.parse(response.body).current_period_end).toBe(new Date(1800000000000).toISOString());
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ subscription_status: 'canceled', current_period_end: new Date(1800000000000).toISOString() }));
  });

  it('rejects unauthenticated cancellation without changing billing', async () => {
    const { handler } = await import('../../netlify/functions/manage-subscription.js');
    expect((await handler({ httpMethod: 'POST', headers: {}, body: '{"action":"cancel"}' })).statusCode).toBe(401);
    expect(updateSubscription).not.toHaveBeenCalled();
  });
});

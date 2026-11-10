import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  event: { id: 'evt-1', type: '', data: { object: {} as Record<string, unknown> } },
  update: vi.fn(), claim: vi.fn(), release: vi.fn(), rpc: vi.fn(), retrieve: vi.fn(),
}));
vi.mock('stripe', () => ({ default: class {
  webhooks = { constructEvent: () => mocks.event };
  subscriptions = { retrieve: mocks.retrieve };
} }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({
  rpc: mocks.rpc,
  from: (table: string) => ({
    insert: mocks.claim,
    update: (fields: unknown) => ({ eq: () => mocks.update(fields), match: () => mocks.update(fields) }),
    delete: () => ({ eq: mocks.release }),
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
  }),
}) }));
vi.mock('../../netlify/functions/_lib/sentry.js', () => ({ captureCriticalError: vi.fn() }));
vi.mock('../../netlify/functions/_lib/resendLifecycle.js', () => ({
  getLifecycleRecipient: vi.fn().mockResolvedValue(null), lifecycleLinks: vi.fn(), safeSendLifecycleEvent: vi.fn(),
}));

describe('Stripe webhook reliability', () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.claim.mockReset().mockResolvedValue({ error: null });
    mocks.update.mockReset().mockResolvedValue({ error: null });
    mocks.release.mockReset().mockResolvedValue({ error: null });
    mocks.rpc.mockReset().mockResolvedValue({ error: null });
    mocks.retrieve.mockReset();
    vi.stubEnv('VITE_STRIPE_CREDITS_20', 'plink_20');
    mocks.event = { id: 'evt-1', type: 'customer.subscription.updated', data: { object: {
      id: 'sub-1', customer: 'cus-1', metadata: { userId: 'user-1' }, status: 'active',
      items: { data: [{ price: { id: 'price-1' }, current_period_end: 1800000000 }] },
    } } };
  });
  async function deliver() {
    const { handler } = await import('../../netlify/functions/stripe-webhook.js');
    return handler({ headers: { 'stripe-signature': 'test' }, body: '{}' });
  }
  it('releases a failed database update for a Stripe retry', async () => {
    mocks.update.mockResolvedValue({ error: { message: 'database unavailable' } });
    expect((await deliver()).statusCode).toBe(500);
    expect(mocks.release).toHaveBeenCalledWith('stripe_event_id', 'evt-1');
  });
  it('reads the billing period from current Stripe subscription items', async () => {
    expect((await deliver()).statusCode).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ current_period_end: new Date(1800000000000).toISOString() }));
  });
  it('does not process a duplicate event', async () => {
    mocks.claim.mockResolvedValue({ error: { code: '23505' } });
    expect(JSON.parse((await deliver()).body).duplicate).toBe(true);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('does not grant credits before payment settles', async () => {
    mocks.event.type = 'checkout.session.completed';
    mocks.event.data.object = { payment_link: 'plink_20', client_reference_id: 'user-1', payment_status: 'unpaid' };
    expect((await deliver()).statusCode).toBe(200);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('grants credits after asynchronous payment succeeds', async () => {
    mocks.event.type = 'checkout.session.async_payment_succeeded';
    mocks.event.data.object = { payment_link: 'plink_20', client_reference_id: 'user-1', payment_status: 'paid' };
    expect((await deliver()).statusCode).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith('increment_credits', { p_user_id: 'user-1', p_amount: 20 });
  });
  it('does not replace an atomic credit increment with a racy balance write', async () => {
    mocks.event.type = 'checkout.session.completed';
    mocks.event.data.object = { payment_link: 'plink_20', client_reference_id: 'user-1', payment_status: 'paid' };
    mocks.rpc.mockResolvedValue({ error: { message: 'database unavailable' } });
    expect((await deliver()).statusCode).toBe(500);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalled();
  });
});

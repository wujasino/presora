import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  getUser,
  getProfile,
  deleteUser,
  signOut,
  listStorage,
  removeStorage,
  retrieveSubscription,
  cancelSubscription,
  deleteRows,
} = vi.hoisted(() => ({
  getUser: vi.fn(),
  getProfile: vi.fn(),
  deleteUser: vi.fn(),
  signOut: vi.fn(),
  listStorage: vi.fn(),
  removeStorage: vi.fn(),
  retrieveSubscription: vi.fn(),
  cancelSubscription: vi.fn(),
  deleteRows: vi.fn(),
}));

vi.mock('stripe', () => ({
  default: class Stripe {
    subscriptions = {
      retrieve: retrieveSubscription,
      cancel: cancelSubscription,
    };
  },
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser,
      admin: { deleteUser, signOut },
    },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: getProfile,
        }),
      }),
      delete: () => ({
        eq: async (_column: string, _value: string) => {
          deleteRows(table);
          return { error: null };
        },
      }),
    }),
    storage: {
      from: () => ({
        list: listStorage,
        remove: removeStorage,
      }),
    },
  }),
}));

describe('delete-account', () => {
  beforeEach(() => {
    vi.resetModules();
    getUser.mockReset().mockResolvedValue({
      data: { user: { id: 'user-1', email: 'user@example.com' } },
      error: null,
    });
    getProfile.mockReset().mockResolvedValue({
      data: { stripe_subscription_id: 'sub-1' },
      error: null,
    });
    deleteUser.mockReset().mockResolvedValue({ error: null });
    signOut.mockReset().mockResolvedValue({ error: null });
    listStorage.mockReset().mockResolvedValue({
      data: [{ id: 'object-1', name: 'avatar.webp' }],
      error: null,
    });
    removeStorage.mockReset().mockResolvedValue({ error: null });
    retrieveSubscription.mockReset().mockResolvedValue({
      id: 'sub-1',
      status: 'active',
      metadata: { userId: 'user-1' },
    });
    cancelSubscription.mockReset().mockResolvedValue({ id: 'sub-1' });
    deleteRows.mockReset();
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_KEY', 'service-role-placeholder');
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_placeholder');
  });

  it('cancels billing, removes account storage, then deletes the Auth user', async () => {
    const { handler } = await import('../../netlify/functions/delete-account.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: '',
    });

    expect(response.statusCode).toBe(200);
    expect(cancelSubscription).toHaveBeenCalledWith('sub-1');
    expect(removeStorage).toHaveBeenCalledWith(['user-1/avatar.webp']);
    expect(deleteRows).toHaveBeenCalledWith('newsletter_subscribers');
    expect(deleteRows).toHaveBeenCalledWith('password_reset_otps');
    expect(deleteUser).toHaveBeenCalledWith('user-1');
    expect(signOut).toHaveBeenCalledWith('valid-token', 'global');
  });

  it('does not delete account data if storage cleanup fails', async () => {
    removeStorage.mockResolvedValue({ error: new Error('storage unavailable') });
    const { handler } = await import('../../netlify/functions/delete-account.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: '',
    });

    expect(response.statusCode).toBe(500);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('removes all storage pages in batches before deleting the account', async () => {
    listStorage.mockReset()
      .mockResolvedValueOnce({ data: Array.from({ length: 1000 }, (_, i) => ({ id: `id-${i}`, name: `avatar-${i}` })), error: null })
      .mockResolvedValueOnce({ data: [{ id: 'last', name: 'last.webp' }], error: null });
    const { handler } = await import('../../netlify/functions/delete-account.js');
    const response = await handler({ httpMethod: 'POST', headers: { authorization: 'Bearer valid-token' }, body: '' });
    expect(response.statusCode).toBe(200);
    expect(listStorage).toHaveBeenNthCalledWith(2, 'user-1', expect.objectContaining({ offset: 1000 }));
    expect(removeStorage).toHaveBeenCalledTimes(2);
    expect(removeStorage.mock.calls[0][0]).toHaveLength(1000);
    expect(removeStorage.mock.calls[1][0]).toEqual(['user-1/last.webp']);
    expect(deleteUser).toHaveBeenCalled();
  });

  it('does not delete the user if the subscription cannot be canceled', async () => {
    cancelSubscription.mockRejectedValue(new Error('Stripe unavailable'));
    const { handler } = await import('../../netlify/functions/delete-account.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: '',
    });

    expect(response.statusCode).toBe(500);
    expect(removeStorage).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('rejects requests without an authenticated session', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error('invalid token') });
    const { handler } = await import('../../netlify/functions/delete-account.js');
    const response = await handler({
      httpMethod: 'POST',
      headers: {},
      body: '',
    });

    expect(response.statusCode).toBe(401);
    expect(deleteUser).not.toHaveBeenCalled();
  });
});

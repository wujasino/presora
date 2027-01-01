import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: { auth: { signUp: mocks.signUp, signInWithPassword: mocks.signInWithPassword } },
}));
vi.mock('@/lib/queryClient', () => ({ queryClient: { clear: vi.fn() } }));
import { loginUser, registerUser } from '@/lib/auth';

describe('Supabase authentication CAPTCHA', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('passes the Turnstile token and registration metadata to Supabase', async () => {
    mocks.signUp.mockResolvedValue({ data: { user: null }, error: null });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await registerUser('test@example.com', 'password', 'turnstile-token', 'referral', true, 'pl');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password',
      options: { captchaToken: 'turnstile-token', data: { referral_code: 'referral', marketing_consent: true, app_language: 'pl' } },
    });
  });

  it('passes the login token and does not retry a consumed token', async () => {
    const error = { status: 503, message: 'Unavailable' };
    mocks.signInWithPassword.mockResolvedValue({ data: null, error });

    await expect(loginUser('test@example.com', 'password', 'turnstile-token')).rejects.toEqual(error);
    expect(mocks.signInWithPassword).toHaveBeenCalledOnce();
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password',
      options: { captchaToken: 'turnstile-token' },
    });
  });
});

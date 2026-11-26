import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('reCAPTCHA failure handling', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_RECAPTCHA_SITE_KEY', 'invalid-site-key');
    const script = document.createElement('script');
    script.dataset.recaptchaV3 = 'true';
    document.head.appendChild(script);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    document.querySelectorAll('script[data-recaptcha-v3]').forEach(script => script.remove());
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('reports an invalid key rather than silently accepting a missing token', async () => {
    vi.stubGlobal('grecaptcha', {
      ready: (callback: () => void) => callback(),
      execute: () => { throw new Error('Invalid site key'); },
    });
    const { getRecaptchaToken } = await import('@/lib/recaptcha');
    await expect(getRecaptchaToken('contact')).rejects.toThrow('Security verification failed');
  });

  it('reports an error when the provider never calls its ready callback', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('grecaptcha', { ready: () => {}, execute: vi.fn() });
    const { getRecaptchaToken } = await import('@/lib/recaptcha');
    const result = expect(getRecaptchaToken('reset_password')).rejects.toThrow('Security verification failed');
    await vi.advanceTimersByTimeAsync(10_000);
    await result;
  });
});

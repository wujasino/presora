import { createHash } from 'node:crypto';
import { test, expect } from './fixtures';
import { buildSession, mockAuth, mockTurnstile } from './mocks/supabase';

test.describe('Google sign-in', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('binds the callback to the browser request and preserves signup intent', async ({ page }) => {
    await mockTurnstile(page);
    await mockAuth(page, buildSession());
    await page.route('**/rest/v1/profiles*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ onboarded: false }) }),
    );
    let challenge = '';
    let sentState = '';
    await page.route('https://accounts.google.com/o/oauth2/v2/auth*', route => {
      const url = new URL(route.request().url());
      sentState = url.searchParams.get('state') || '';
      challenge = url.searchParams.get('code_challenge') || '';
      const redirect = new URL(url.searchParams.get('redirect_uri') || '');
      redirect.searchParams.set('code', 'fake-authorization-code');
      redirect.searchParams.set('state', sentState);
      return route.fulfill({ status: 302, headers: { location: redirect.toString() }, body: '' });
    });

    let receivedVerifier = '';
    await page.route('**/.netlify/functions/google-token-exchange', route => {
      const body = route.request().postDataJSON() as { code_verifier: string };
      receivedVerifier = body.code_verifier;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id_token: 'fake-id-token' }) });
    });

    await page.goto('/register?plan=solo');
    await page.getByRole('button', { name: /google/i }).click();
    await expect(page).toHaveURL(/\/onboarding\?plan=solo/, { timeout: 15000 });
    expect(sentState).toHaveLength(43);
    expect(receivedVerifier).toHaveLength(86);
    expect(sentState).not.toBe(receivedVerifier);
    expect(createHash('sha256').update(receivedVerifier).digest('base64url')).toBe(challenge);
  });

  test('rejects unsolicited callbacks without exchanging a code', async ({ page }) => {
    let exchangeCalled = false;
    await page.route('**/.netlify/functions/google-token-exchange', route => {
      exchangeCalled = true;
      return route.abort();
    });
    await page.goto(`/auth/google/callback?code=fake-code&state=${'a'.repeat(43)}`);
    await expect(page.getByRole('heading', { name: 'Błąd logowania' })).toBeVisible();
    expect(exchangeCalled).toBe(false);
    await expect(page).toHaveURL(/\/auth\/google\/callback$/);
  });

  test('allows a returning user to retry after cancelling Google consent', async ({ page }) => {
    await mockTurnstile(page);
    await mockAuth(page, buildSession());
    await page.route('**/rest/v1/profiles*', route =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ onboarded: true }) }),
    );
    let attempts = 0;
    await page.route('https://accounts.google.com/o/oauth2/v2/auth*', route => {
      attempts++;
      const request = new URL(route.request().url());
      const redirect = new URL(request.searchParams.get('redirect_uri') || '');
      redirect.searchParams.set('state', request.searchParams.get('state') || '');
      if (attempts === 1) redirect.searchParams.set('error', 'access_denied');
      else redirect.searchParams.set('code', 'fake-authorization-code');
      return route.fulfill({ status: 302, headers: { location: redirect.toString() }, body: '' });
    });
    let exchanges = 0;
    await page.route('**/.netlify/functions/google-token-exchange', route => {
      exchanges++;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id_token: 'fake-id-token' }) });
    });

    await page.goto('/login');
    await page.getByRole('button', { name: /google/i }).click();
    await expect(page.getByText('Anulowano logowanie przez Google.')).toBeVisible();
    expect(exchanges).toBe(0);
    await page.getByRole('button', { name: 'Wróć do logowania' }).click();
    await page.getByRole('button', { name: /google/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    expect(exchanges).toBe(1);
  });
});

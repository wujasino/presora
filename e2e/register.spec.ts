import { test, expect } from './fixtures';
import { mockAuth, buildSession } from './mocks/supabase';

test.describe('Register', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('successful signup moves to the email-code step', async ({ page, registerPage }) => {
    await mockAuth(page, buildSession({ email: 'new.user@example.com' }));
    let recaptchaRequested = false;
    page.on('request', request => {
      if (request.url().includes('/recaptcha/api.js') || request.url().includes('/.netlify/functions/verify-recaptcha')) {
        recaptchaRequested = true;
      }
    });

    await registerPage.goto();
    await registerPage.fill('new.user@example.com', 'Str0ng!Passw0rd', 'Str0ng!Passw0rd');
    await registerPage.submit();

    await registerPage.expectOnVerifyCodeStep();
    expect(recaptchaRequested).toBe(false);
  });

  test('mismatched passwords are flagged before submit', async ({ registerPage }) => {
    await registerPage.goto();
    await registerPage.fill('new.user@example.com', 'Str0ng!Passw0rd', 'different-password');

    await expect(registerPage.mismatchWarning).toBeVisible();
    await expect(registerPage.submitButton).toBeDisabled();
  });

  test('password requirements are checked before signup', async ({ page, registerPage }) => {
    let signupRequests = 0;
    await page.route('**/auth/v1/signup*', async route => {
      signupRequests++;
      await route.abort();
    });

    await registerPage.goto();
    await registerPage.fill('new.user@example.com', 'PASSWORD1!', 'PASSWORD1!');
    await expect(page.getByText('Lowercase letter (a–z)')).toBeVisible();
    await registerPage.submit();
    await expect(page.getByText('Your password must meet all the requirements listed below.')).toBeVisible();
    expect(signupRequests).toBe(0);

    await registerPage.fill('new.user@example.com', 'Password1 ', 'Password1 ');
    await registerPage.submit();
    await expect(page.getByText('Your password must meet all the requirements listed below.')).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test('signup failure (e.g. email already registered) shows an inline error', async ({ page, registerPage }) => {
    await page.route('**/auth/v1/signup*', route =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'user_already_exists', error_description: 'User already registered', msg: 'User already registered' }),
      })
    );

    await registerPage.goto();
    await registerPage.fill('existing.user@example.com', 'Str0ng!Passw0rd', 'Str0ng!Passw0rd');
    await registerPage.submit();

    await expect(page.getByText(/already registered/i)).toBeVisible();
  });

  test('shows a clear message when the server rejects the password character requirements', async ({ page, registerPage }) => {
    await page.route('**/auth/v1/signup*', route =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({ code: 'weak_password', msg: 'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789, !@#' }),
      })
    );

    await registerPage.goto();
    await registerPage.fill('new.user@example.com', 'Str0ng!Passw0rd');
    await registerPage.submit();
    await expect(page.getByText(/The server rejected this password\. Details:/)).toBeVisible();
  });
});

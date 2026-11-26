import { test, expect } from './fixtures';

// Public marketing pages need no auth and no mocked backend — sanity-check
// that they render and stay free of console errors across the render.
test.describe('Public pages', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('landing page renders the hero and navbar', async ({ page, consoleIssues }) => {
    await page.goto('/');
    // On mobile the navbar collapses "Sign in" behind a hamburger menu, so
    // check for the wordmark instead — present in both layouts.
    await expect(page.getByRole('link', { name: 'Presora — AI brand visibility' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'See what ChatGPT, Claude and Gemini say about your brand.',
    );
    await expect(page.getByText('The GEO workflow, all in one view')).toBeVisible();
    await expect(page.getByText('Visibility score across five dimensions')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your brand data stays yours' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      const mainNavigation = page.getByLabel('Main');
      await mainNavigation.getByRole('button', { name: 'Home' }).hover();
      await expect(mainNavigation.getByRole('link', { name: 'FAQ' })).toBeVisible();
      await expect(mainNavigation.getByRole('link', { name: 'Contact' })).toBeVisible();
      await expect(mainNavigation.getByRole('link', { name: 'About' })).toBeVisible();
    }
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('hero beams animate and respect reduced motion', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('#landing-hero');
    const gradients = hero.locator('div[aria-hidden="true"] svg linearGradient');
    await expect(gradients).toHaveCount(4);
    await expect(hero.locator('.model-marquee')).toHaveCount(0);
    const first = gradients.first();
    const initial = await first.getAttribute('x1');
    await expect.poll(() => first.getAttribute('x1')).not.toBe(initial);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(gradients).toHaveCount(0);
  });

  test('pricing page lists plans', async ({ page, consoleIssues }) => {
    await page.goto('/pricing');
    await expect(page.getByText(/free/i).first()).toBeVisible();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('about page renders', async ({ page, consoleIssues }) => {
    await page.goto('/about');
    await expect(page.locator('body')).toBeVisible();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('contact page renders a working form', async ({ page, consoleIssues }) => {
    await page.goto('/contact');
    await expect(page.getByLabel('Full name *')).toBeVisible();
    await expect(page.getByLabel('Work email *')).toBeVisible();
    await expect(page.getByLabel('Company / Agency name')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('contact form blocks submission until the consent checkbox is checked', async ({ page, consoleIssues }) => {
    await page.goto('/contact');
    const submit = page.getByRole('button', { name: 'Send message' });
    const consent = page.locator('#contact-consent');

    await expect(submit).toBeDisabled();
    await consent.click();
    await expect(submit).toBeEnabled();
    await consent.click();
    await expect(submit).toBeDisabled();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('status page reports live health check results', async ({ page, consoleIssues }) => {
    await page.route('**/.netlify/functions/health*', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'operational',
        timestamp: new Date().toISOString(),
        checks: { app: { status: 'operational' }, database: { status: 'operational', latencyMs: 42 } },
      }),
    }));

    await page.goto('/status');
    await expect(page.getByText('Operational').first()).toBeVisible();
    await expect(page.getByText('42ms')).toBeVisible();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('unauthenticated visitor is redirected away from a protected route', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});

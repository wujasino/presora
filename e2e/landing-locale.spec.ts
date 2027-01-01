import { test, expect } from './fixtures';

test.describe('Landing language and theme', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('switches the landing page to Polish and remembers the selection', async ({ page, consoleIssues }) => {
    await page.goto('/');
    const language = page.getByRole('group', { name: 'Language' });
    await expect(language.getByRole('button')).toHaveCount(2);
    await language.getByRole('button', { name: 'Polski' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Sprawdź, co ChatGPT, Claude i Gemini mówią o Twojej marce.',
    );
    await expect(page.getByText('Presora pyta modele AI o Twoją markę i pokazuje, jak jest opisywana, którzy konkurenci są polecani zamiast niej i co poprawić, by AI polecało właśnie Ciebie. Dla firm i agencji.')).toBeVisible();
    await expect(page.locator('#landing-hero').getByRole('link', { name: 'Rozpocznij bezpłatnie' })).toHaveAttribute('href', '/register');
    await expect(page.locator('#landing-hero').getByRole('link', { name: 'Zobacz przykładowy raport' })).toHaveAttribute('href', '#sample-report');
    await expect(page.getByRole('heading', { name: 'Śledź zmiany w czasie' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sprawdź, co się zmieniło' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Obserwuj poprawę' })).toBeVisible();
    await expect(page.getByText(/landing_guard_/)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Zamień niepewność w konkretne działania' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Od odpowiedzi AI do planu działania' })).toBeVisible();
    await expect(page.getByText(/landing_(geo_feature|pain|how)_/)).toHaveCount(0);
    await expect(page.getByText('Wszystko z planu Starter')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Często zadawane pytania' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Język' }).getByRole('button', { name: 'Polski' })).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('bb_locale'))).toBe('pl');

    await expect(page.getByRole('dialog', { name: 'Zgoda na pliki cookie' })).toBeVisible();
    await page.getByRole('button', { name: 'Akceptuj wszystkie' }).click();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: 'Otwórz czat' }).click();
    await expect(page.getByRole('dialog', { name: 'Zapytaj Presorę' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ile to kosztuje?' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Zobacz przykładowy raport' })).toHaveCount(0);

    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });

  test('keeps the sample report anchored when changing language', async ({ page }) => {
    await page.goto('/');
    const insight = page.getByText('Visibility score across five dimensions', { exact: true });
    await expect(insight).toBeVisible();
    // Wait for the layout to settle before measuring.
    await expect.poll(async () => {
      const first = await insight.evaluate((element) => element.getBoundingClientRect().top);
      await page.waitForTimeout(150);
      return Math.abs(first - (await insight.evaluate((element) => element.getBoundingClientRect().top)));
    }).toBe(0);

    await insight.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      window.scrollTo({
        top: window.scrollY + rect.top + rect.height / 2 - window.innerHeight * 0.45,
        behavior: 'instant',
      });
    });
    const topBefore = await insight.evaluate((element) => element.getBoundingClientRect().top);

    // The navbar is absolutely positioned at the page top, so a regular click would
    // scroll the toggle into view first. Dispatch the click in place to keep the
    // scrolled-down position this test is anchoring.
    await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Polski' }).dispatchEvent('click');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    const translatedInsight = page.getByText('Wynik widoczności w pięciu wymiarach', { exact: true });
    await expect(translatedInsight).toBeVisible();
    const topAfter = await translatedInsight.evaluate((element) => element.getBoundingClientRect().top);

    expect(Math.abs(topAfter - topBefore)).toBeLessThan(1);
  });

  test('keeps the app light when a previous dark preference is saved', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('bb_theme', 'dark'));
    await page.goto('/pricing');

    await expect(page.locator('html')).toHaveClass(/light/);
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  });

  test('shows the translated hero without a scan form', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('See what ChatGPT, Claude and Gemini say about your brand.');
    await expect(page.getByText('Presora asks AI models about your brand and shows how it is described, which competitors get recommended instead, and what to fix so AI recommends you. For businesses and agencies.')).toBeVisible();
    await expect(page.locator('#landing-hero').getByLabel('Brand name to scan')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Track changes over time' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'See what changed' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Track recovery' })).toBeVisible();
    await expect(page.getByText(/landing_guard_/)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Turn uncertainty into clear next steps' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'From AI answers to an action plan' })).toBeVisible();
    await expect(page.getByText(/landing_(geo_feature|pain|how)_/)).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(0);
  });

  test('keeps the sign-up and contact links available without a hero scan', async ({ page, consoleIssues }) => {
    await page.goto('/');
    await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Polski' }).click();

    const hero = page.locator('#landing-hero');
    await expect(hero.getByLabel('Nazwa marki do skanowania')).toHaveCount(0);
    await expect(hero.getByRole('link', { name: 'Rozpocznij bezpłatnie' })).toHaveAttribute('href', '/register');
    await expect(page.locator('#faq').getByRole('link', { name: 'Skontaktuj się z nami' })).toHaveAttribute('href', '/contact');
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });
});

import { test, expect } from './fixtures';

test.describe('Landing language and theme', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('switches the landing page to Polish and remembers the selection', async ({ page, consoleIssues }) => {
    await page.goto('/');
    const language = page.getByLabel('Language');
    await expect(language.locator('option')).toHaveCount(2);
    await expect(language).toHaveCSS('color-scheme', 'light');
    await page.getByLabel('Language').selectOption('pl');

    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Sprawdź, co ChatGPT, Claude i Gemini mówią o Twojej marce.',
    );
    await expect(page.getByText('Monitoruj, jak modele AI opisują marki klientów, porównuj je z konkurencją i przygotowuj konkretne rekomendacje oraz raporty pod marką swojej agencji.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zobacz przykładowy raport' })).toHaveAttribute('href', '#sample-report');
    await expect(page.getByRole('link', { name: 'Poznaj cennik' })).toHaveAttribute('href', '#pricing');
    await expect(page.getByText('Stały monitoring', { exact: true })).toBeVisible();
    await expect(page.getByText('Sygnały oparte na dowodach', { exact: true })).toBeVisible();
    await expect(page.getByText('Dalsze działania', { exact: true })).toBeVisible();
    await expect(page.getByText(/landing_guard_/)).toHaveCount(0);
    await expect(page.getByText('Wyzwania GEO', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Od odpowiedzi AI do planu działania' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Monitoruj wiele marek naraz' })).toBeVisible();
    await expect(page.getByText(/landing_(geo_feature|pain|how)_/)).toHaveCount(0);
    await expect(page.getByText('Wszystko z planu Starter')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Często zadawane pytania' })).toBeVisible();
    await expect(page.getByLabel('Język')).toHaveValue('pl');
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
    await expect(page.getByText('See how AI models describe your clients’ brands, compare them with competitors, and prepare actionable recommendations and reports under your agency’s brand.')).toBeVisible();
    await expect(page.locator('#landing-hero').getByLabel('Brand name to scan')).toHaveCount(0);
    await expect(page.getByText('Ongoing monitoring', { exact: true })).toBeVisible();
    await expect(page.getByText('Evidence-backed signals', { exact: true })).toBeVisible();
    await expect(page.getByText('Follow-up', { exact: true })).toBeVisible();
    await expect(page.getByText(/landing_guard_/)).toHaveCount(0);
    await expect(page.getByText('GEO challenges', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'From AI answers to an action plan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Monitor many brands at once' })).toBeVisible();
    await expect(page.getByText(/landing_(geo_feature|pain|how)_/)).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(0);
  });

  test('keeps the sample report and product links available without a hero scan', async ({ page, consoleIssues }) => {
    await page.goto('/');
    await page.getByLabel('Language').selectOption('pl');

    await expect(page.locator('#landing-hero').getByLabel('Nazwa marki do skanowania')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Zobacz przykładowy raport' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Przykładowy raport dla klienta' })).toBeVisible();
    expect(consoleIssues, JSON.stringify(consoleIssues)).toEqual([]);
  });
});

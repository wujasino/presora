import { expect, test } from './fixtures';

test.describe('Legal pages', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const [path, title] of [
    ['/polityka-prywatnosci', 'Polityka prywatności Serwisu Presora PL'],
    ['/regulamin', 'Regulamin strony internetowej'],
  ]) {
    test(`${path} displays legal content as regular text`, async ({ page }) => {
      await page.goto(path);

      const document = page.locator('.legal-document');
      await expect(document).toBeVisible();
      await expect(document.locator('h1, h2').filter({ hasText: title }).first()).toBeVisible();
      await expect(document.locator('table')).toHaveCount(0);
      await expect(document.locator('svg')).toHaveCount(0);
      await expect(document.locator('[style]')).toHaveCount(0);
      if (path === '/regulamin') {
        await expect(document.locator('h2').first()).toHaveCSS('text-align', 'center');
      }
    });
  }
});

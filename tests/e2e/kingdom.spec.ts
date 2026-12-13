import { test, expect } from '@playwright/test';
test.use({ locale: 'ru-RU' });
test('Répertoire 284, ajout réversible et langue automatique', async ({
  page,
}) => {
  await page.goto('./');
  const lang = page.locator('header select');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(lang).toHaveValue('ru');
  await expect(page.locator('header button').first()).toHaveAttribute(
    'title',
    'Импортировать',
  );
  await page.locator('.catalog summary').click();
  await page.getByRole('button', { name: 'AoA', exact: true }).click();
  await page.locator('.bulk').click();
  await expect(page.locator('#list .row')).toHaveCount(18);
  await page.locator('#undo').click();
  await expect(page.locator('#list .row')).toHaveCount(2);
  await lang.selectOption('fr');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('#list')).toContainText('AoA');
  await expect(lang).toHaveValue('fr');
  await expect(lang.locator('option')).toHaveText(['EN', 'FR', 'RU']);
  await lang.selectOption('ru');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});

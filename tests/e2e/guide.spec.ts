import { test, expect } from '@playwright/test';
test('Le guide conserve la langue et laisse le plan ouvert', async ({
  page,
}) => {
  await page.goto('./');
  await page.locator('header select').selectOption('fr');
  const opened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Guide' }).click();
  const guide = await opened;
  await expect(
    guide.getByRole('heading', { name: 'Préparer un KvK' }),
  ).toBeVisible();
  await expect(guide.locator('section')).toHaveCount(5);
  await expect(page.locator('canvas')).toBeVisible();
});

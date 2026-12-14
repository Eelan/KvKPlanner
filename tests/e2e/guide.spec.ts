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

for (const language of ['fr', 'en', 'ru', 'de']) {
  test('Guide illustré sur mobile · ' + language, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('./guide/?lang=' + language);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    const images = page.locator('.shot img');
    await expect(images).toHaveCount(6);
    for (const img of await images.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute(
        'src',
        new RegExp('/guide/' + language + '/'),
      );
      await expect
        .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.locator('.shot').nth(3).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

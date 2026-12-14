import { test, expect } from '@playwright/test';
test('Plan local, historique, traduction et fichiers', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('./');

  await expect(page.locator('canvas')).toBeVisible();
  await page.locator('#add').click();
  await page.getByLabel('Tag', { exact: true }).fill('ABC');
  await page.getByText('Enregistrer', { exact: true }).click();
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  const total = page.locator('strong');
  await expect(total).toHaveText('1 / 1176');
  await page.locator('#undo').click();
  await expect(total).toHaveText('0 / 1176');
  await page.getByLabel('Rétablir').click();
  await page.getByLabel('Langue').selectOption('en');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('KvK Planner');
  await expect(total).toHaveText('1 / 1176');
  for (const ext of ['JSON', 'PNG']) {
    const pending = page.waitForEvent('download');
    await page
      .getByRole('button', {
        name: ext === 'JSON' ? 'Export' : 'Export image',
        exact: true,
      })
      .click();
    const file = await pending;
    expect(await file.failure()).toBeNull();
    if (ext === 'JSON') {
      page.on('dialog', (d) => d.accept());
      await page.locator('#clear').click();
      await expect(total).toHaveText('0 / 1176');
      await page.locator('input[type=file]').setInputFiles(await file.path());
      await expect(total).toHaveText('1 / 1176');
    }
  }
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  expect(errors).toEqual([]);
});
test('Écraser reste indépendant des outils et disparaît dans Territoires', async ({
  page,
}) => {
  await page.goto('./');
  const toggle = page.getByRole('switch', { name: 'Écraser' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await page.getByRole('button', { name: 'Pinceau' }).click();
  await expect(toggle).toBeChecked();
  await page.getByRole('button', { name: 'Partagé', exact: true }).click();
  await expect(toggle).toHaveCount(0);
  await page.getByRole('button', { name: 'Déploiement', exact: true }).click();
  await expect(toggle).toBeChecked();
});

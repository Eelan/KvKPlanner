import { test, expect } from '@playwright/test';

test('Une importation invalide conserve le plan courant', async ({ page }) => {
  await page.goto('./');
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  const total = page.locator('strong');
  await expect(total).toHaveText('1 / 1176');
  const dialog = page.waitForEvent('dialog');
  const upload = page.locator('input[type=file]').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  const message = await dialog;
  expect(message.type()).toBe('alert');
  await message.accept();
  await upload;
  await expect(total).toHaveText('1 / 1176');
  await page.reload();
  await expect(total).toHaveText('1 / 1176');
});

test('Sans stockage local, le dessin reste disponible', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled');
      },
    });
  });
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('indisponible');
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  await expect(page.locator('strong')).toHaveText('1 / 1176');
  await page.locator('#undo').click();
  await expect(page.locator('strong')).toHaveText('0 / 1176');
});

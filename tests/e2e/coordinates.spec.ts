import { test, expect } from '@playwright/test';
test('Les coordonnées de jeu sont disponibles sans saisie', async ({
  page,
}) => {
  await page.goto('./');
  const canvas = page.locator('canvas');
  const toggle = page.getByLabel('Coordonnées du jeu');
  await expect(toggle).toBeChecked();
  await expect(page.locator('.alignment input').first()).not.toBeVisible();
  const box = await canvas.boundingBox();
  if (!box) throw Error('Missing canvas');
  // The first cell centre is at 84 + 24 in the 1848 px canvas.
  const position = {
    x: (box.width * 108) / 1848,
    y: (box.height * 108) / 1848,
  };
  await canvas.hover({ position });
  await expect(page.locator('.info')).toContainText('X 449 · Y 551');
  await page.locator('.alignment summary').click();
  const x = page.locator('.alignment input').first();
  await x.fill('480');
  await x.blur();
  await page.getByText('Rétablir les coordonnées du jeu').click();
  await expect(x).toHaveValue('449');
  await toggle.uncheck();
  await page.reload();
  await canvas.hover({ position });
  await expect(page.locator('.info')).toContainText('X 1 · Y 1');
});

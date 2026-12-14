import { test, expect } from '@playwright/test';
test('Les coordonnées de jeu sont disponibles sans saisie', async ({
  page,
}) => {
  await page.goto('./');
  const canvas = page.locator('canvas');
  const game = page.getByRole('button', { name: 'Jeu', exact: true });
  await expect(game).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.map-settings input')).toHaveCount(0);
  const box = await canvas.boundingBox();
  if (!box) throw Error('Missing canvas');
  // The first cell centre is at 84 + 24 in the 1848 px canvas.
  const position = {
    x: (box.width * 108) / 1848,
    y: (box.height * 108) / 1848,
  };
  await canvas.hover({ position });
  await expect(page.locator('.info')).toContainText('X 449 · Y 551');
  await page.getByRole('button', { name: 'Grille', exact: true }).click();
  await page.reload();
  await expect(game).toHaveAttribute('aria-pressed', 'false');
  await canvas.hover({ position });
  await expect(page.locator('.info')).toContainText('X 1 · Y 1');
});
test('Le tag suit la sélection et son affichage se mémorise', async ({
  page,
}) => {
  await page.goto('./');
  const toggle = page.getByRole('switch', { name: 'Tags des alliances' });
  const badge = toggle.locator('.badge');
  await expect(badge).toHaveText('NOVA');
  await page.locator('.catalog summary').click();
  await page.locator('.roster').getByText('AoA', { exact: true }).click();
  await expect(badge).toHaveText('AoA');
  const color = await page
    .locator('#list button[aria-pressed=true] i')
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect(badge).toHaveCSS('background-color', color);
  await toggle.click();
  await page.reload();
  await expect(toggle).not.toBeChecked();
});

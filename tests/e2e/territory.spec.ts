import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('Le compteur suit la sélection avant validation et le verrou protège la frontière', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Partagé', exact: true }).click();
  await page.locator('.sides button').last().click();
  const canvas = page.locator('canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw Error('Missing canvas');
  const point = (col: number) => box.x + (box.width * (108 + 48 * col)) / 1848;
  const y = box.y + (box.height * 108) / 1848;
  await page.mouse.move(point(0), y);
  const neutral = page.locator('.split-mode path[fill="#909cad"]');
  const original = await neutral.getAttribute('d');
  await page.mouse.down();
  await page.mouse.move(point(2), y);
  await expect(neutral).not.toHaveAttribute('d', original!);
  const total = page.locator('strong');
  await expect(total).toHaveText('0 / 585');
  await page.mouse.up();
  await page.locator('.lock').click();
  await expect(page.locator('.split-mode button').first()).toBeDisabled();
  await page.locator('.modes button').nth(1).click();
  await canvas.click({ position: { x: 72, y: 72 } });
  await expect(total).toHaveText('0 / 585');
  await expect(page.locator('.samples')).toHaveCount(0);
});
test('Le mode libre conserve le partage personnalisé', async ({ page }) => {
  await page.goto('./');
  const modes = page.getByRole('group', { name: 'Accord territorial' });
  const free = modes.getByRole('button', { name: 'Libre' });
  const shared = modes.getByRole('button', { name: 'Partagé' });
  await expect(free).toHaveAttribute('aria-pressed', 'true');
  await shared.click();
  await page.getByRole('button', { name: 'Tout neutraliser' }).click();
  await expect(page.locator('strong')).toHaveText('0 / 0');
  await free.click();
  await expect(page.locator('strong')).toHaveText('0 / 1176');
  await shared.click();
  await expect(page.locator('strong')).toHaveText('0 / 0');
});
async function snapshot(page: Page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les territoires' }).click();
  const image = await pending;
  expect(image.suggestedFilename()).toBe('kvk-territories.png');
  return createHash('sha256')
    .update(await readFile(await image.path()))
    .digest('hex');
}
test('Frontières, verrouillage, sauvegarde et conflits', async ({ page }) => {
  await page.goto('./');
  const first = { position: { x: 72, y: 72 } };
  const canvas = page.locator('canvas');
  await canvas.click(first);
  await page.getByRole('button', { name: 'Partagé', exact: true }).click();
  const total = page.locator('strong');
  await expect(total).toHaveText('1 / 588');
  const enemy = page.locator('.kingdoms input').last();
  await enemy.fill('285');
  await enemy.blur();
  await page.getByRole('button', { name: 'Inverser les territoires' }).click();
  await expect(total).toHaveText('0 / 588');
  await expect(page.locator('.conflict')).toContainText('1');
  await page.locator('#undo').click();
  await page.locator('.sides button').nth(1).click();
  await canvas.click(first);
  await expect(total).toHaveText('0 / 587');
  await page.locator('.lock').click();
  await page.reload();
  await expect(enemy).toHaveValue('285');
  await expect(page.locator('.lock')).toHaveText('Déverrouiller');
  page.on('dialog', (d) => d.accept());
  await page.locator('.conflict button').click();
  await expect(page.locator('.conflict')).toHaveCount(0);
  await canvas.click(first);
  await expect(total).toHaveText('0 / 587');
  await page.locator('.lock').click();
  await page.getByText('Tout neutraliser').click();
  await expect(total).toHaveText('0 / 0');
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test('Le PNG de négociation ne révèle ni titre ni affectations', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Partagé', exact: true }).click();
  const before = await snapshot(page);
  await page.locator('.modes button').first().click();
  await page.locator('#title').fill('Private title');
  await page.locator('#title').blur();
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  await expect(page.locator('strong')).toHaveText('1 / 588');
  const full = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Exporter le déploiement complet' })
    .click();
  expect((await full).suggestedFilename()).toBe('kvk.png');
  await page.locator('.modes button').nth(1).click();
  expect(await snapshot(page)).toBe(before);
});

import { test, expect } from '@playwright/test';
test('Administration du 284 et retour au brouillon partagé', async ({
  page,
}) => {
  test.skip(process.env.VITE_ENABLE_LOGIN !== 'true');
  const accounts = [
    {
      user_id: 'one',
      email: 'admin@example.org',
      confirmed: true,
      role: 'admin',
    },
    {
      user_id: 'two',
      email: 'player@example.org',
      confirmed: true,
      role: 'viewer',
    },
    {
      user_id: 'three',
      email: 'new@example.org',
      confirmed: false,
      role: 'viewer',
    },
  ];
  let updates = 0;
  await page.route('**/auth/v1/**', (r) =>
    r.fulfill({
      json: {
        access_token: 'example',
        refresh_token: 'example',
        expires_in: 3600,
        token_type: 'bearer',
        user: { id: 'one', email: accounts[0].email },
      },
    }),
  );
  await page.route('**/rest/v1/**', (r) => {
    const url = r.request().url();
    if (url.includes('kvk_editors'))
      return r.fulfill({ json: [{ user_id: 'one', role: 'admin' }] });
    if (url.includes('kvk_plans'))
      return r.fulfill({ json: [{ plan: null, revision: 0 }] });
    if (url.includes('kvk_accounts_284')) return r.fulfill({ json: accounts });
    expect(r.request().postDataJSON()).toEqual({
      target: 'two',
      expected_role: 'viewer',
      new_role: 'editor',
    });
    updates++;
    accounts[1].role = 'editor';
    return r.fulfill({ status: 204 });
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Connexion' }).click();
  await page.getByLabel('Adresse e-mail').fill(accounts[0].email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('example');
  await page.locator('dialog[open] .gold').click();
  await expect(
    page.getByRole('link', { name: 'Gestion des utilisateurs' }),
  ).toBeVisible();
  await page.locator('#title').fill('Nouveau plan');
  await page.locator('#title').blur();
  await page.getByRole('link', { name: 'Gestion des utilisateurs' }).click();
  await expect(page.locator('.member')).toHaveCount(3);
  await expect(
    page.getByRole('button', { name: 'Modifier le rôle' }),
  ).toHaveCount(1);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole('searchbox').fill('player');
  await expect(page.locator('.member')).toHaveCount(1);
  await page.getByRole('button', { name: 'Modifier le rôle' }).click();
  await page.locator('dialog select').selectOption('editor');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.member .role')).toHaveText('Éditeur');
  expect(updates).toBe(1);
  await page.locator('.admin-page a').click();
  await expect(page.locator('#title')).toHaveValue('Nouveau plan');
});

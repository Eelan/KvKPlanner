import { test, expect } from '@playwright/test';
test.use({ locale: 'fr-FR' });
test('Connexion et retour local sans modifier le plan', async ({ page }) => {
  let approved = false;
  let writes = 0;
  await page.route('**/rest/v1/kvk_editors**', (r) =>
    r.fulfill({ json: approved ? [{ user_id: 'example' }] : [] }),
  );
  await page.route('**/rest/v1/kvk_plans**', (r) => {
    if (r.request().method() === 'PATCH') {
      expect(r.request().postDataJSON().plan.agreement.home).toBe(284);
      expect(r.request().url()).toContain('revision=eq.0');
      writes++;
      return r.fulfill({ json: [{ revision: 1 }] });
    }
    return r.fulfill({ json: [{ plan: null, revision: 0 }] });
  });
  let attempts = 0;
  await page.route('**/auth/v1/**', async (route) => {
    if (route.request().url().includes('/logout'))
      return route.fulfill({ status: 204 });
    attempts++;
    if (attempts === 1)
      return route.fulfill({ status: 400, json: { message: 'invalid' } });
    return route.fulfill({
      json: {
        access_token: 'example',
        refresh_token: 'example',
        expires_in: 3600,
        token_type: 'bearer',
        user: { id: 'example', email: 'player@example.org' },
      },
    });
  });
  await page.goto('./');
  const login = page
    .locator('header')
    .getByRole('button', { name: 'Connexion', exact: true });
  const logout = page.getByRole('button', { name: 'Déconnexion' });
  await expect(page.getByRole('switch', { name: 'Mode local' })).toHaveCount(0);
  await expect(login).toBeVisible();
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  await expect(page.locator('strong')).toHaveText('1 / 1176');
  await expect(
    page.getByRole('button', { name: 'Déplacer la carte' }).locator('svg'),
  ).toBeVisible();
  await login.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading')).toHaveText('Connexion');
  await expect(dialog).not.toContainText('Ravenhold');
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  for (const password of ['wrong', 'example']) {
    await dialog.getByLabel('Mot de passe').fill(password);
    await dialog.getByRole('button', { name: 'Connexion' }).click();
    if (password === 'wrong')
      await expect(dialog.getByRole('alert')).toBeVisible();
  }
  await expect(logout).toBeVisible();
  await expect(page.getByText(/Lecture seule/)).toBeVisible();
  await expect(page.locator('#title')).not.toBeEditable();
  await expect(page.locator('#clear')).toHaveCount(0);
  await expect(page.locator('strong')).toHaveText('0 / 1176');
  await expect(page.getByText('Publier le plan')).toHaveCount(0);
  approved = true;
  await page.getByText('Actualiser').click();
  await expect(page.locator('#title')).toBeEditable();
  await page.locator('#title').fill('Shared 284');
  await page.locator('#title').blur();
  page.once('dialog', (d) => d.accept());
  await page.getByText(/Publier le plan/).click();
  await expect(page.getByText(/Plan publié/)).toBeVisible();
  expect(writes).toBe(1);
  await logout.click();
  await expect(login).toBeVisible();
  await expect(page.locator('strong')).toHaveText('1 / 1176');
  await expect(page.locator('#title')).not.toHaveValue('Shared 284');
});
test('Inscription et récupération par e-mail', async ({ page }) => {
  const paths: string[] = [];
  await page.route('**/auth/v1/**', (r) => {
    if (r.request().url().includes('/signup'))
      expect(r.request().postDataJSON().data.language).toBe('fr');
    paths.push(new URL(r.request().url()).pathname);
    return r.fulfill({ json: {} });
  });
  await page.goto('./');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    'noindex',
  );
  await page.getByRole('button', { name: 'Connexion' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Inscription').click();
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  await dialog.getByLabel('Mot de passe').fill('Example-test-284');
  await dialog.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(dialog.getByText(/Avant de vous connecter/)).toBeVisible();
  await expect(dialog.getByRole('button')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Connexion' }).click();
  await dialog.getByText('Mot de passe oublié ?').click();
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  await dialog.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(dialog.getByText(/Si un compte existe/)).toBeVisible();
  expect(paths).toEqual(['/auth/v1/signup', '/auth/v1/recover']);
});

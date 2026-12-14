import { test, expect } from '@playwright/test';
test.use({ locale: 'fr-FR' });
const enabled = process.env.VITE_ENABLE_LOGIN === 'true';
test('Connexion suspendue, carte locale disponible', async ({ page }) => {
  test.skip(enabled);
  await page.goto('./');
  const login = page.getByRole('button', { name: 'Connexion' });
  await expect(login).toBeDisabled();
  await expect(login).toHaveAttribute('title', /temporairement indisponible/);
  await page.locator('canvas').click({ position: { x: 72, y: 72 } });
  await expect(page.locator('strong')).toHaveText('1 / 1176');
});
test('Connexion et retour local sans modifier le plan', async ({ page }) => {
  test.skip(!enabled);
  let approved = false;
  let writes = 0;
  await page.route('**/rest/v1/kvk_editors**', (r) =>
    r.fulfill({
      json: approved ? [{ user_id: 'example', role: 'editor' }] : [],
    }),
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
  await expect(page.locator('a[href="#admin"]')).toHaveCount(0);
  await expect(page.locator('#title')).not.toBeEditable();
  await expect(page.locator('#clear')).toHaveCount(0);
  await expect(page.locator('strong')).toHaveText('0 / 1176');
  await expect(page.getByText('Publier le plan')).toHaveCount(0);
  approved = true;
  await page.getByText('Actualiser').click();
  await expect(page.locator('#title')).toBeEditable();
  await expect(page.locator('a[href="#admin"]')).toHaveCount(0);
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
  test.skip(!enabled);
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
  await expect(dialog.getByRole('status')).toContainText('1 heure');
  await expect(
    dialog.getByRole('button', { name: 'Renvoyer le lien de confirmation' }),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Connexion' }).click();
  await dialog.getByText('Mot de passe oublié ?').click();
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  await dialog.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(dialog.getByText(/Si un compte existe/)).toBeVisible();
  expect(paths).toEqual(['/auth/v1/signup', '/auth/v1/recover']);
});
test('Lien expiré et renvoi sans mot de passe', async ({ page }) => {
  let requests = 0;
  await page.route('**/auth/v1/**', (r) => {
    requests++;
    expect(new URL(r.request().url()).pathname).toBe('/auth/v1/resend');
    expect(r.request().postDataJSON()).toMatchObject({
      email: 'player@example.org',
      type: 'signup',
    });
    return r.fulfill({ json: {} });
  });
  await page.goto(
    './#error=access_denied&error_code=otp_expired&error_description=expired',
  );
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('alert')).toContainText('a expiré');
  expect(new URL(page.url()).hash).toBe('');
  await expect(dialog.locator('input[type=password]')).toHaveCount(0);
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  await dialog.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(dialog.getByRole('status')).toContainText('dernier e-mail');
  expect(requests).toBe(1);
});
test('Adresse en attente et limite de renvoi', async ({ page }) => {
  test.skip(!enabled);
  await page.route('**/auth/v1/**', (r) =>
    r.request().url().includes('/token')
      ? r.fulfill({
          status: 400,
          json: { error_code: 'email_not_confirmed', message: 'Unconfirmed' },
        })
      : r.fulfill({ status: 429, json: { message: 'Limit' } }),
  );
  await page.goto('./');
  await page.getByRole('button', { name: 'Connexion' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Adresse e-mail').fill('player@example.org');
  await dialog.getByLabel('Mot de passe', { exact: true }).fill('example');
  await dialog.getByRole('button', { name: 'Connexion' }).click();
  await expect(dialog.getByRole('alert')).toContainText(
    'Avant de vous connecter',
  );
  await expect(dialog.getByLabel('Adresse e-mail')).toHaveValue(
    'player@example.org',
  );
  await dialog.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Trop de demandes');
});
test('Confirmation vérifiée avant affichage du succès', async ({ page }) => {
  await page.route('**/auth/v1/user', (r) =>
    r.fulfill({
      json: {
        id: 'example',
        email: 'player@example.org',
        email_confirmed_at: '2026-01-01T00:00:00Z',
      },
    }),
  );
  await page.goto('./#access_token=example&type=signup');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('status')).toContainText('Adresse confirmée');
  if (enabled)
    await expect(dialog.getByLabel('Adresse e-mail')).toHaveValue(
      'player@example.org',
    );
  else {
    await expect(dialog.locator('input')).toHaveCount(0);
    await expect(dialog).toContainText('temporairement indisponible');
  }
  expect(new URL(page.url()).hash).toBe('');
});

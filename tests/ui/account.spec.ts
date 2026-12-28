import { randomUUID } from 'node:crypto';
import { buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Conta', () => {
  test('CON01 - cadastra uma conta e já entra nela', async ({ page, auth }) => {
    const user = buildUser();
    await page.goto('/register');
    await auth.register(user);
    await expect(auth.menuLink(user.username)).toBeVisible();
    await expect(page).toHaveURL('/');
    await expect(auth.menuLink('Sign in')).toBeHidden();
  });

  test('CON02 - recusa cadastro com nome já usado', async ({ page, auth }) => {
    await page.goto('/register');
    await auth.register({ ...buildUser(), username: seed.author });
    await expect(auth.errors).toHaveText(['username has already been taken']);
    await expect(page).toHaveURL('/register');
  });

  test('CON03 - e-mail mal formado não sai do navegador', async ({ page, auth }) => {
    const sent: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') sent.push(request.url());
    });
    await page.goto('/register');
    await auth.register({ ...buildUser(), email: 'sem-arroba' });
    await expect(auth.errors).toHaveText(['email is invalid']);
    expect(sent).toEqual([]);
  });

  test('CON04 - o botão de cadastro só libera com tudo preenchido', async ({ page, auth }) => {
    await page.goto('/register');
    await expect(auth.signUpButton).toBeDisabled();
    await page.getByPlaceholder('Username').fill('ana');
    await page.getByPlaceholder('Email').fill('ana@example.com');
    await expect(auth.signUpButton).toBeDisabled();
    await page.getByPlaceholder('Password').fill('senha');
    await expect(auth.signUpButton).toBeEnabled();
  });

  test('CON05 - entra com e-mail e senha corretos', async ({ page, auth, user }) => {
    await page.goto('/');
    await auth.menuLink('Sign in').click();
    await auth.login(user);
    await expect(auth.menuLink(user.username)).toBeVisible();
    await expect(page).toHaveURL('/');
  });

  test('CON06 - recusa senha incorreta', async ({ page, auth, user }) => {
    await page.goto('/login');
    await auth.login({ email: user.email, password: randomUUID() });
    await expect(auth.errors).toHaveText(['credentials invalid']);
    await expect(auth.menuLink('Sign in')).toBeVisible();
  });

  test('CON07 - a sessão continua depois de recarregar', async ({ page, home, user, signIn }) => {
    await signIn();
    await page.goto('/');
    await expect(home.menuLink(user.username)).toBeVisible();
    await page.reload();
    await expect(home.menuLink(user.username)).toBeVisible();
  });

  test('CON08 - sai da conta', async ({ page, settings, user, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await settings.logoutButton.click();
    await expect(settings.menuLink('Sign in')).toBeVisible();
    await page.reload();
    await expect(settings.menuLink('Sign in')).toBeVisible();
    await expect(settings.menuLink(user.username)).toBeHidden();
  });

  test('CON09 - altera a biografia, e o perfil e a API mostram a nova', async ({ api, settings, profile, user, page, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await expect(settings.username).toHaveValue(user.username);
    await expect(settings.email).toHaveValue(user.email);
    await settings.bio.fill('Analista de Qualidade');
    await settings.updateButton.click();
    await expect(page).toHaveURL(`/profile/${user.username}`);
    await expect(profile.bio).toHaveText('Analista de Qualidade');
    expect((await api.send('GET', '/user')).body.user.bio).toBe('Analista de Qualidade');
  });

  test('CON10 - troca a senha e entra com a nova', async ({ page, settings, auth, user, signIn }) => {
    const password = randomUUID();
    await signIn();
    await page.goto('/settings');
    await settings.password.fill(password);
    await settings.updateButton.click();
    await expect(page).toHaveURL(`/profile/${user.username}`);
    await settings.menuLink('Settings').click();
    await settings.logoutButton.click();
    await settings.menuLink('Sign in').click();
    await expect(auth.signInTitle).toBeVisible();
    await auth.login({ email: user.email, password });
    await expect(auth.menuLink(user.username)).toBeVisible();
  });

  test('CON11 - alterna entre login e cadastro', async ({ page, auth }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Need an account?' }).click();
    await expect(page).toHaveURL('/register');
    await expect(auth.signUpButton).toBeVisible();
    await page.getByRole('link', { name: 'Have an account?' }).click();
    await expect(auth.signInTitle).toBeVisible();
  });

  test('CON12 - entra com a tecla Enter', async ({ page, auth, user }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Email').fill(user.email);
    await page.getByPlaceholder('Password').fill(user.password);
    await page.getByPlaceholder('Password').press('Enter');
    await expect(auth.menuLink(user.username)).toBeVisible();
  });

  test('CON13 - troca o nome e a foto, e o menu acompanha', async ({ page, settings, profile, user, signIn }) => {
    const { username } = buildUser();
    const image = '/assets/conduit-logo.svg';
    await signIn();
    await page.goto('/settings');
    await settings.username.fill(username);
    await page.getByPlaceholder('URL of profile picture').fill(image);
    await settings.updateButton.click();
    await expect(page).toHaveURL(`/profile/${username}`);
    await expect(profile.name).toHaveText(username);
    await expect(profile.picture).toHaveAttribute('src', image);
    await expect(profile.menuLink(username).locator('img')).toHaveAttribute('src', image);
    await expect(profile.menuLink(user.username)).toBeHidden();
  });

  test('CON14 - mostra o erro quando o novo e-mail é mal formado', async ({ page, settings, user: _user, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await settings.email.fill('sem-arroba');
    await settings.updateButton.click();
    await expect(settings.errors).toHaveText(['email is invalid']);
    await expect(page).toHaveURL('/settings');
    await expect(settings.updateButton).toBeEnabled();
  });
});

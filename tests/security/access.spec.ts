import { randomUUID } from 'node:crypto';
import { buildArticle, buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

const article = `/articles/${seed.slug}`;

test.describe('Segurança: controle de acesso', () => {
  for (const [method, path, data] of [
    ['GET', '/user'],
    ['PUT', '/user', { user: { bio: 'x' } }],
    ['GET', '/articles/feed'],
    ['POST', '/articles', { article: buildArticle() }],
    ['PUT', article, { article: { body: 'x' } }],
    ['DELETE', article],
    ['POST', `${article}/favorite`],
    ['POST', `${article}/comments`, { comment: { body: 'x' } }],
    ['DELETE', `${article}/comments/1`],
    ['POST', `/profiles/${seed.author}/follow`],
  ] as const) {
    test(`SEG01 - ${method} ${path} exige login`, async ({ api }) => {
      const { status, body } = await api.send(method, path, data);
      expect(status).toBe(401);
      expect(body.errors).toHaveProperty('token');
    });
  }

  test('SEG02 - recusa token inventado', async ({ api }) => {
    expect((await api.send('GET', '/user', undefined, randomUUID())).status).toBe(401);
  });

  test('SEG03 - uma conta não altera nem apaga o que é de outra', async ({ api, article: target, user: owner }) => {
    const comment = await api.createComment(target.slug, 'Comentário do dono');
    await api.register(buildUser());
    expect((await api.send('PUT', `/articles/${target.slug}`, { article: { body: 'x' } })).status).toBe(403);
    expect((await api.send('DELETE', `/articles/${target.slug}`)).status).toBe(403);
    expect((await api.send('DELETE', `/articles/${target.slug}/comments/${comment.id}`)).status).toBe(403);

    await api.login(owner);
    expect((await api.send('GET', `/articles/${target.slug}`)).body.article).toEqual(target);
    expect((await api.send('GET', `/articles/${target.slug}/comments`)).body.comments).toHaveLength(1);
  });

  test('SEG04 - o editor do artigo de outra pessoa volta para o início', async ({ page, home, user: _user, signIn }) => {
    await signIn();
    await page.goto(`/editor/${seed.slug}`);
    await expect(page).toHaveURL('/');
    await expect(home.preview(seed.title)).toBeVisible();
  });

  for (const path of ['/settings', '/editor', `/editor/${seed.slug}`, '/?feed=following']) {
    test(`SEG05 - visitante que abre ${path} vai para o login`, async ({ page, auth }) => {
      await page.goto(path);
      await expect(page).toHaveURL('/login');
      await expect(auth.signInTitle).toBeVisible();
    });
  }

  test('SEG06 - entrar de novo invalida o token anterior', async ({ api, user }) => {
    const oldToken = api.token;
    // Dentro do mesmo segundo a demo devolve o mesmo token (defeito D21).
    await expect(async () => {
      await api.login(user);
      expect(api.token).not.toBe(oldToken);
    }).toPass();
    expect((await api.send('GET', '/user')).status).toBe(200);
    expect((await api.send('GET', '/user', undefined, oldToken)).status).toBe(401);
  });

  test('SEG07 - sair apaga o token do navegador', async ({ page, settings, user: _user, signIn }) => {
    const token = () => page.evaluate(() => localStorage.getItem('jwtToken'));
    await signIn();
    await page.goto('/settings');
    await expect(settings.logoutButton).toBeVisible();
    expect(await token()).toBeTruthy();
    await settings.logoutButton.click();
    await expect(settings.menuLink('Sign in')).toBeVisible();
    expect(await token()).toBeNull();
  });
});

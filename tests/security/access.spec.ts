import { randomUUID } from 'node:crypto';
import { apiUrl } from '../../src/api-client';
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

  test('SEG16 - quem não é autor nem dono do artigo não apaga o comentário', async ({ api, article: target }) => {
    await api.register(buildUser());
    const comment = await api.createComment(target.slug, 'Comentário do leitor');
    await api.register(buildUser());
    expect((await api.send('DELETE', `/articles/${target.slug}/comments/${comment.id}`)).status).toBe(403);
    expect((await api.send('GET', `/articles/${target.slug}/comments`)).body.comments).toHaveLength(1);
  });

  test('SEG17 - campos que a conta não controla são ignorados', async ({ api, user }) => {
    const forged = { author: { username: seed.author }, createdAt: '2000-01-01T00:00:00.000Z', favoritesCount: 999, slug: 'forjado' };
    const article = await api.createArticle({ ...buildArticle(), ...forged });
    expect(article).toMatchObject({ author: { username: user.username }, favoritesCount: 0 });
    expect(article.slug).not.toBe(forged.slug);
    expect(article.createdAt).not.toBe(forged.createdAt);

    await api.send('PUT', `/articles/${article.slug}`, { article: forged });
    expect((await api.send('GET', `/articles/${article.slug}`)).body.article).toMatchObject({
      author: { username: user.username },
      favoritesCount: 0,
      createdAt: article.createdAt,
    });

    const { body } = await api.send('POST', `/articles/${article.slug}/comments`, { comment: { body: 'Oi', ...forged } });
    expect(body.comment.author.username).toBe(user.username);
  });

  test('SEG18 - o token só vale inteiro e no cabeçalho certo', async ({ api, request, user: _user }) => {
    const token = api.token!;
    const attempts: Record<string, { path?: string; headers?: Record<string, string> }> = {
      'cortado': { headers: { Authorization: `Token ${token.slice(0, -1)}` } },
      'em maiúsculas': { headers: { Authorization: `Token ${token.toUpperCase()}` } },
      'vazio': { headers: { Authorization: 'Token ' } },
      'sem o prefixo': { headers: { Authorization: token } },
      'no endereço': { path: `?token=${token}` },
      'em cookie': { headers: { Cookie: `token=${token}; jwtToken=${token}` } },
    };
    for (const [name, { path = '', headers }] of Object.entries(attempts)) {
      expect((await request.get(`${apiUrl}/user${path}`, { headers })).status(), `token ${name}`).toBe(401);
    }
    expect((await api.send('GET', '/user')).status).toBe(200);
  });

  test('SEG19 - um GET não vira exclusão por cabeçalho ou parâmetro', async ({ api, request, article: target }) => {
    const url = `${apiUrl}/articles/${target.slug}`;
    await request.get(`${url}?_method=DELETE`, {
      headers: { Authorization: `Token ${api.token}`, 'X-HTTP-Method-Override': 'DELETE' },
    });
    expect((await api.send('GET', `/articles/${target.slug}`)).status).toBe(200);
  });

  test('SEG20 - token adulterado no navegador é apagado', async ({ api, page, home, user: _user, signIn }) => {
    api.token = randomUUID();
    await signIn();
    await page.goto('/');
    await expect(home.menuLink('Sign in')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('jwtToken'))).toBeNull();
  });

  test('SEG21 - depois de sair, voltar não mostra os dados da conta', async ({ page, home, settings, user, signIn }) => {
    await signIn();
    await page.goto('/');
    await home.menuLink('Settings').click();
    await expect(settings.email).toHaveValue(user.email);
    await settings.logoutButton.click();
    await expect(settings.menuLink('Sign in')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/login');
    await expect(page.getByText(user.username)).toHaveCount(0);
  });

  test('SEG22 - quem entra depois no mesmo navegador não vê a conta anterior', async ({ page, api, auth, settings, user: first, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await expect(settings.email).toHaveValue(first.email);
    await settings.logoutButton.click();
    const second = buildUser();
    await api.register(second);
    await settings.menuLink('Sign in').click();
    await expect(auth.signInTitle).toBeVisible();
    await auth.login(second);
    await expect(auth.menuLink(second.username)).toBeVisible();
    await auth.menuLink('Settings').click();
    await expect(settings.email).toHaveValue(second.email);
    await expect(settings.menuLink(first.username)).toHaveCount(0);
  });
});

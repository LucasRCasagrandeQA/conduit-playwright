import { apiUrl } from '../../src/api-client';
import { buildArticle, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// A resposta da API é trocada no navegador: a demo não recebe carga nem erro de verdade.
test.describe('Falhas da API simuladas', () => {
  test('FAL01 - avisa que está carregando enquanto a API demora', async ({ page, home }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(`${apiUrl}/articles?*`, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/');
    await expect(home.loading).toBeVisible();
    release();
    await expect(home.preview(seed.title)).toBeVisible();
    await expect(home.loading).toBeHidden();
  });

  test('FAL02 - sem conexão, o login avisa e deixa tentar de novo', async ({ page, auth, user }) => {
    await page.goto('/login');
    await page.route(`${apiUrl}/users/login`, (route) => route.abort('internetdisconnected'));
    await auth.login(user);
    await expect(auth.errors).toContainText('Unable to connect');
    await page.unroute(`${apiUrl}/users/login`);
    await auth.signInButton.click();
    await expect(auth.menuLink(user.username)).toBeVisible();
  });

  test('FAL03 - erro 500 ao publicar não perde o texto', async ({ page, editor, articlePage, user: _user, signIn }) => {
    const data = buildArticle();
    await signIn();
    await page.goto('/editor');
    await editor.fill(data);
    await page.route(`${apiUrl}/articles`, (route) => route.fulfill({ status: 500 }));
    await editor.publishButton.click();
    await expect(editor.errors).toHaveCount(1);
    await expect(editor.body).toHaveValue(data.body);
    await page.unroute(`${apiUrl}/articles`);
    await editor.publishButton.click();
    await expect(articlePage.title).toHaveText(data.title);
  });

  test('FAL04 - com a API fora do ar a sessão é mantida e volta sozinha', async ({ page, home, user, signIn }) => {
    await page.route(`${apiUrl}/user`, (route) => route.fulfill({ status: 503 }));
    await signIn();
    await page.goto('/');
    await expect(home.menu).toContainText('Connecting...');
    await page.unroute(`${apiUrl}/user`);
    await expect(home.menuLink(user.username)).toBeVisible();
  });

  test('FAL05 - sessão vencida no meio do uso sai da conta', async ({ page, articlePage, user: _user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await expect(articlePage.commentInput).toBeVisible();
    await page.route(`${apiUrl}/articles/*/comments`, (route) =>
      route.fulfill({ status: 401, json: { errors: { token: ['is missing'] } } }),
    );
    await articlePage.postComment('Comentário');
    await expect(articlePage.menuLink('Sign in')).toBeVisible();
    await expect(articlePage.commentInput).toBeHidden();
  });

  test('FAL06 - clicar duas vezes em publicar cria um artigo só', async ({ api, page, editor, articlePage, user, signIn }) => {
    const data = buildArticle();
    await signIn();
    await page.goto('/editor');
    await editor.fill(data);
    // Sem a pausa, os dois cliques chegam no mesmo instante, o que uma pessoa não consegue fazer.
    await editor.publishButton.dblclick({ delay: 50 });
    await expect(articlePage.title).toHaveText(data.title);
    expect((await api.send('GET', `/articles?author=${user.username}`)).body.articlesCount).toBe(1);
  });
});

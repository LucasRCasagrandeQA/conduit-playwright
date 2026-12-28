import { apiUrl } from '../../src/api-client';
import { buildArticle, buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// A tela já carregou quando a verificação final começa: esperar pouco basta.
const expectSoon = expect.configure({ timeout: 4_000 });

// Mesma regra de tests/api/known-defects.spec.ts.
test.describe('Defeitos conhecidos', () => {
  test('D10 - do perfil de outra pessoa, o menu leva ao próprio perfil', async ({ page, profile, user, signIn }) => {
    await signIn();
    await profile.open(seed.author);
    await expect(profile.name).toHaveText(seed.author);
    await profile.menuLink(user.username).click();
    await expect(page).toHaveURL(`/profile/${user.username}`);
    test.fail(true, 'O endereço muda, mas a tela continua com o perfil anterior');
    await expectSoon(profile.name).toHaveText(user.username);
  });

  for (const [id, path, request] of [
    ['D11', '/article/nao-existe', '/articles/nao-existe'],
    ['D12', '/profile/nao-existe', '/profiles/nao-existe'],
  ]) {
    test(`${id} - ${path} avisa que não foi encontrado`, async ({ page, home }) => {
      const response = page.waitForResponse(apiUrl + request);
      await page.goto(path);
      expect((await response).status()).toBe(404);
      await expect(home.menuLink('Sign in')).toBeVisible();
      test.fail(true, 'A API responde 404 com o motivo, mas a página fica em branco');
      await expectSoon(home.errors).not.toHaveCount(0);
    });
  }

  test('D13 - endereço desconhecido mostra uma página', async ({ page, home }) => {
    await page.goto('/pagina-que-nao-existe');
    await expect(home.menuLink('Sign in')).toBeVisible();
    test.fail(true, 'A página fica em branco, só com menu e rodapé');
    await expectSoon(page.locator('h1')).not.toHaveCount(0);
  });

  test('D14 - quem já entrou e abre /login vai para a página inicial', async ({ page, home, user, signIn }) => {
    await signIn();
    await page.goto('/login');
    await expect(home.menuLink(user.username)).toBeVisible();
    test.fail(true, 'A página fica em branco, só com menu e rodapé');
    await expectSoon(home.globalFeed).toBeVisible();
  });

  test('D15 - a lista avisa quando a API falha', async ({ page, home }) => {
    await page.route(`${apiUrl}/articles?*`, (route) => route.fulfill({ status: 500 }));
    const response = page.waitForResponse(`${apiUrl}/articles?*`);
    await page.goto('/');
    expect((await response).status()).toBe(500);
    await expect(home.popularTags).not.toHaveCount(0);
    test.fail(true, 'A tela mostra "Loading articles..." para sempre');
    await expectSoon(home.loading).toBeHidden();
  });

  test('D16 - o comentário pode ser apagado pelo teclado', async ({ api, articlePage, article, signIn }) => {
    await api.createComment(article.slug, 'Comentário');
    await signIn();
    await articlePage.open(article.slug);
    const options = articlePage.comment('Comentário').locator('.mod-options');
    await expect(options).toBeVisible();
    test.fail(true, 'A lixeira é só um ícone com clique: não recebe foco nem tem nome para leitor de tela');
    await expectSoon(options.getByRole('button')).toBeVisible();
  });

  test('D03 - quem salva um artigo com título vazio recebe aviso', async ({ page, articlePage, editor, user: _user, api, signIn }) => {
    const { slug, title } = await api.createArticle(buildArticle());
    await signIn();
    await articlePage.open(slug);
    await articlePage.editLink.click();
    await expect(editor.title).toHaveValue(title);
    await editor.title.fill('');
    await editor.publishButton.click();
    await expect(page).not.toHaveURL(`/article/${slug}`);
    test.fail(true, 'O artigo é salvo, some da tela e não abre mais');
    await expectSoon(editor.errors).toHaveText(["title can't be blank"]);
  });

  test('D24 - avisa quando não consegue apagar o artigo', async ({ page, articlePage, article, signIn }) => {
    await signIn();
    await articlePage.open(article.slug);
    await expect(articlePage.deleteButton).toBeVisible();
    await page.route(`${apiUrl}/articles/${article.slug}`, (route) => route.fulfill({ status: 500 }));
    const response = page.waitForResponse(`${apiUrl}/articles/${article.slug}`);
    await articlePage.deleteButton.click();
    expect((await response).status()).toBe(500);
    await expect(articlePage.title).toBeVisible();
    test.fail(true, 'Nada aparece, e o botão fica com aparência de desativado');
    await expectSoon(articlePage.errors).not.toHaveCount(0);
  });

  test('D25 - abre o perfil de quem tem barra no nome', async ({ api, page, home, profile, signIn }) => {
    const user = buildUser();
    user.username += '/a';
    await api.register(user);
    await signIn();
    await page.goto('/');
    await home.menuLink(user.username).click();
    await expect(page).toHaveURL(/profile/);
    test.fail(true, 'O cadastro aceita o nome, mas o perfil fica em branco');
    await expectSoon(profile.name).toHaveText(user.username);
  });

  test('D35 - o perfil de quem tem ponto no nome abre pelo endereço', async ({ api, page, profile, signIn }) => {
    const user = buildUser();
    user.username = user.username.replace('-', '.');
    await api.register(user);
    await signIn();
    await page.goto('/');
    await profile.menuLink(user.username).click();
    await expect(profile.name).toHaveText(user.username);
    const status = (await page.reload())!.status();
    test.fail(true, 'O servidor procura um arquivo com esse nome e responde 404. O mesmo vale para tags, como node.js');
    expect(status).toBe(200);
  });
});

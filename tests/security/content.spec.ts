import type { Page } from '@playwright/test';
import { buildArticle } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// Script inofensivo: só marca uma variável na página do próprio teste.
const html = '<img src="/nao-existe.png" onerror="window.executou = true"><script>window.executou = true</script>';
const executed = (page: Page) => page.evaluate(() => 'executou' in window);

test.describe('Segurança: conteúdo digitado', () => {
  test('SEG08 - HTML no texto do artigo não executa script', async ({ api, page, articlePage, user: _user, signIn }) => {
    const { slug } = await api.createArticle(buildArticle({ body: `${html}\n\nFim do texto` }));
    await signIn();
    const image = page.waitForResponse('**/nao-existe.png');
    await articlePage.open(slug);
    await expect(articlePage.content).toContainText('Fim do texto');
    await image;
    await expect(articlePage.content.locator('script, [onerror]')).toHaveCount(0);
    expect(await executed(page)).toBe(false);
  });

  test('SEG09 - link javascript: no artigo é neutralizado', async ({ api, articlePage, user: _user, signIn }) => {
    const { slug } = await api.createArticle(buildArticle({ body: '[clique](javascript:window.executou=true)' }));
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.content.getByText('clique')).toBeVisible();
    await expect(articlePage.content.locator('a[href^="javascript:"]')).toHaveCount(0);
  });

  test('SEG10 - HTML no título, na tag e no comentário aparece como texto', async ({ api, page, articlePage, user: _user, signIn }) => {
    const { slug } = await api.createArticle(buildArticle({ title: '<b>Título</b>', tagList: ['<i>tag</i>'] }));
    await api.createComment(slug, html);
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.title).toHaveText('<b>Título</b>');
    await expect(articlePage.tags).toHaveText(['<i>tag</i>']);
    await expect(articlePage.comments).toContainText(html);
    expect(await executed(page)).toBe(false);
  });

  test('SEG11 - HTML na biografia aparece como texto', async ({ api, page, profile, user, signIn }) => {
    await api.send('PUT', '/user', { user: { bio: html } });
    await signIn();
    await profile.open(user.username);
    await expect(profile.bio).toHaveText(html);
    expect(await executed(page)).toBe(false);
  });

  test('SEG23 - formulário, moldura e estilo no artigo são retirados', async ({ api, articlePage, user: _user, signIn }) => {
    const body = [
      'Início',
      '<form action="https://site.example"><input type="password"><button>Entrar</button></form>',
      '<iframe src="https://site.example"></iframe>',
      '<style>body { display: none }</style>',
      '<div style="position: fixed; inset: 0">Capa</div>',
      'Fim',
    ].join('\n\n');
    const { slug } = await api.createArticle(buildArticle({ body }));
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.content).toContainText('Fim');
    await expect(articlePage.content.locator('form, input, button, iframe, style, [style]')).toHaveCount(0);
  });

  test('SEG24 - imagem de outro site não recebe o token nem o endereço do artigo', async ({ api, page, articlePage, user: _user, signIn }) => {
    const image = 'https://imagem.example/foto.svg';
    // O domínio não existe: a resposta é dada no navegador.
    await page.route(image, (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
    const { slug } = await api.createArticle(buildArticle({ body: `![foto](${image})` }));
    await signIn();
    const sent = page.waitForRequest(image);
    await articlePage.open(slug);
    const headers = await (await sent).allHeaders();
    expect(JSON.stringify(headers)).not.toContain(api.token);
    expect(JSON.stringify(headers)).not.toContain(slug);
  });

  test('SEG25 - endereço javascript: na foto do perfil não executa', async ({ api, page, profile, user, signIn }) => {
    await api.send('PUT', '/user', { user: { image: 'javascript:window.executou=true' } });
    await signIn();
    await profile.open(user.username);
    await profile.picture.click();
    await expect(profile.name).toHaveText(user.username);
    expect(await executed(page)).toBe(false);
  });

  test('SEG26 - HTML no endereço da tag aparece como texto', async ({ page, home }) => {
    const tag = '<img src=x onerror=executou=true>';
    await page.goto(`/tag/${encodeURIComponent(tag)}`);
    await expect(home.activeTab).toHaveText(tag);
    await expect(home.emptyList).toBeVisible();
    expect(await executed(page)).toBe(false);
  });
});

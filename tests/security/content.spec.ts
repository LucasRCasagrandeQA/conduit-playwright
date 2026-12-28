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
});

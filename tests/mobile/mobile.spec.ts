import { buildArticle, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

const overflow = () => document.documentElement.scrollWidth - window.innerWidth;

test.describe('Celular', () => {
  for (const path of ['/', '/login', '/register', `/article/${seed.slug}`, `/profile/${seed.author}`]) {
    test(`MOB01 - ${path} cabe na largura da tela`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading').filter({ visible: true }).first()).toBeVisible();
      expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
    });
  }

  for (const path of ['/editor', '/settings']) {
    test(`MOB02 - ${path} cabe na largura da tela`, async ({ page, user: _user, signIn }) => {
      await signIn();
      await page.goto(path);
      await expect(page.getByRole('textbox').first()).toBeVisible();
      expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
    });
  }

  test('MOB03 - do login ao comentário no próprio artigo', async ({ page, auth, home, editor, articlePage, user }) => {
    const data = buildArticle();
    await page.goto('/login');
    await auth.login(user);
    await home.menuLink('New Article').tap();
    await editor.fill(data);
    await editor.publishButton.tap();
    await expect(articlePage.title).toHaveText(data.title);
    await articlePage.postComment('Comentário pelo celular');
    await expect(articlePage.comment('pelo celular')).toContainText(user.username);
  });

  test('D23 - título longo sem espaços cabe na tela', async ({ api, page, articlePage, user: _user, signIn }) => {
    const { slug } = await api.createArticle(buildArticle({ title: 'a'.repeat(100) }));
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.title).toBeVisible();
    test.fail(true, 'O título não quebra a linha, e a página inteira passa a rolar para o lado');
    expect(await page.evaluate(overflow)).toBeLessThanOrEqual(0);
  });
});

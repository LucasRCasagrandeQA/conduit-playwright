import { buildArticle, buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// Roda no Firefox e no WebKit, o motor do Safari. No Chromium, tests/ui cobre os mesmos passos com mais detalhe.
test.describe('Outros navegadores', () => {
  test('NAV01 - o visitante abre um artigo e filtra por tag', async ({ page, home, articlePage }) => {
    await page.goto('/');
    await home.preview(seed.title).getByRole('heading').click();
    await expect(articlePage.title).toHaveText(seed.title);
    await page.goto('/tag/react');
    await expect(home.previews).toHaveCount(1);
  });

  test('NAV02 - cadastra, publica, comenta e sai', async ({ page, auth, home, editor, articlePage, settings }) => {
    const user = buildUser();
    const data = buildArticle();
    await page.goto('/register');
    await auth.register(user);
    await expect(auth.menuLink(user.username)).toBeVisible();
    await home.menuLink('New Article').click();
    await editor.fill(data);
    await editor.publishButton.click();
    await expect(articlePage.title).toHaveText(data.title);
    await articlePage.postComment('Comentário do teste');
    await expect(articlePage.comment('Comentário do teste')).toBeVisible();
    await settings.menuLink('Settings').click();
    await settings.logoutButton.click();
    await expect(settings.menuLink('Sign in')).toBeVisible();
  });
});

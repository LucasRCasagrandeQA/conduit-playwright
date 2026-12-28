import { buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Comentários, favoritos e perfis', () => {
  test('SOC01 - publica e apaga um comentário', async ({ page, articlePage, user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await articlePage.postComment('Comentário do teste');
    const comment = articlePage.comment('Comentário do teste');
    await expect(comment).toContainText(user.username);
    await expect(articlePage.commentInput).toHaveValue('');
    await page.reload();
    await expect(comment).toBeVisible();

    await articlePage.deleteComment('Comentário do teste');
    await expect(comment).toBeHidden();
    await page.reload();
    await expect(articlePage.comments).not.toHaveCount(0);
    await expect(comment).toBeHidden();
  });

  test('SOC02 - avisa quando o comentário está vazio', async ({ articlePage, user: _user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await articlePage.postComment('');
    await expect(articlePage.errors).toHaveText(["body can't be blank"]);
  });

  test('SOC03 - só o autor vê a opção de apagar o comentário', async ({ api, articlePage, user: _author, article, signIn }) => {
    await api.createComment(article.slug, 'Comentário do autor');
    await api.register(buildUser());
    await api.createComment(article.slug, 'Comentário do leitor');
    await signIn();
    await articlePage.open(article.slug);
    await expect(articlePage.comment('do leitor').locator('.mod-options')).toBeVisible();
    await expect(articlePage.comment('do autor')).toBeVisible();
    await expect(articlePage.comment('do autor').locator('.mod-options')).toBeHidden();
  });

  test('SOC04 - o visitante lê os comentários e recebe convite para entrar', async ({ page, articlePage }) => {
    await articlePage.open(seed.slug);
    await expect(articlePage.comments).not.toHaveCount(0);
    await expect(page.getByText('to add comments on this article.')).toBeVisible();
    await expect(articlePage.commentInput).toBeHidden();
  });

  test('SOC05 - favorita um artigo, que passa a aparecer no perfil', async ({ page, articlePage, profile, user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await articlePage.favoriteButton.click();
    await expect(articlePage.favoriteButton).toContainText('Unfavorite Article');
    await profile.open(user.username);
    await expect(profile.emptyList).toBeVisible();
    await profile.favoritesTab.click();
    await expect(page).toHaveURL(`/profile/${user.username}/favorites`);
    await expect(profile.preview(seed.title)).toBeVisible();
  });

  test('SOC06 - segue e deixa de seguir pelo artigo', async ({ api, articlePage, user: _user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await expect(articlePage.followButton).toHaveText(`Follow ${seed.author}`);
    await articlePage.followButton.click();
    await expect(articlePage.followButton).toHaveText(`Unfollow ${seed.author}`);
    expect((await api.send('GET', `/profiles/${seed.author}`)).body.profile.following).toBe(true);
    await articlePage.followButton.click();
    await expect(articlePage.followButton).toHaveText(`Follow ${seed.author}`);
  });

  test('SOC07 - o próprio perfil mostra os artigos e o atalho de configurações', async ({ page, home, profile, user, article, signIn }) => {
    await signIn();
    await page.goto('/');
    await home.menuLink(user.username).click();
    await expect(profile.name).toHaveText(user.username);
    await expect(profile.preview(article.title)).toBeVisible();
    await expect(profile.followButton).toBeHidden();
    await expect(profile.picture).toHaveAttribute('src', /default-avatar/);
    await profile.settingsLink.click();
    await expect(page).toHaveURL('/settings');
  });

  test('SOC08 - visitante que tenta favoritar ou seguir vai para cadastro ou login', async ({ page, articlePage }) => {
    await articlePage.open(seed.slug);
    await articlePage.favoriteButton.click();
    await expect(page).toHaveURL('/register');
    await articlePage.open(seed.slug);
    await articlePage.followButton.click();
    await expect(page).toHaveURL('/login');
  });

  test('SOC09 - desfavoritar pelo perfil tira o artigo da aba', async ({ api, page, profile, user, article, signIn }) => {
    await api.send('POST', `/articles/${article.slug}/favorite`);
    await signIn();
    await page.goto(`/profile/${user.username}/favorites`);
    const button = profile.preview(article.title).getByRole('button');
    await expect(button).toHaveText('1');
    await button.click();
    await expect(button).toHaveText('0');
    await page.reload();
    await expect(profile.emptyList).toBeVisible();
  });

  test('SOC10 - o comentário mais recente fica no topo, também depois de recarregar', async ({ api, page, articlePage, article, signIn }) => {
    await api.createComment(article.slug, 'Primeiro');
    await signIn();
    await articlePage.open(article.slug);
    await expect(articlePage.comments).toHaveCount(1);
    await articlePage.postComment('Segundo');
    const texts = articlePage.comments.locator('.card-text');
    await expect(texts).toHaveText(['Segundo', 'Primeiro']);
    await page.reload();
    await expect(texts).toHaveText(['Segundo', 'Primeiro']);
  });
});

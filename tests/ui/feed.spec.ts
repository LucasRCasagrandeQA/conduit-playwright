import { buildArticle, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Página inicial', () => {
  test('INI01 - o visitante vê os artigos e abre um deles', async ({ page, home, articlePage }) => {
    await page.goto('/');
    await expect(home.yourFeed).toBeHidden();
    await home.preview(seed.title).getByRole('heading').click();
    await expect(page).toHaveURL(`/article/${seed.slug}`);
    await expect(articlePage.title).toHaveText(seed.title);
  });

  test('INI02 - filtra por uma tag popular e volta para todos', async ({ page, home }) => {
    await page.goto('/');
    await expect(home.previews).not.toHaveCount(1);
    await home.popularTags.filter({ hasText: /^\s*react\s*$/ }).click();
    await expect(page).toHaveURL('/tag/react');
    await expect(home.activeTab).toHaveText('react');
    await expect(home.previews).toHaveCount(1);
    await home.globalFeed.click();
    await expect(home.previews).not.toHaveCount(1);
  });

  test('INI03 - divide a lista em páginas de 10 artigos', async ({ api, page, home, user: _user, signIn }) => {
    const { body } = await api.send('GET', '/articles');
    for (let total = body.articlesCount; total < 12; total++) await api.createArticle(buildArticle());
    await signIn();
    await page.goto('/');
    await expect(home.previews).toHaveCount(10);
    await home.pageButton(2).click();
    await expect(page).toHaveURL('/?page=2');
    await expect(home.previews).toHaveCount(2);
    await page.reload();
    await expect(home.previews).toHaveCount(2);
  });

  test('INI04 - o feed pessoal começa vazio e mostra quem a conta segue', async ({ page, home, profile, user: _user, signIn }) => {
    await signIn();
    await page.goto('/');
    await home.yourFeed.click();
    await expect(page.getByText('Your feed is empty.')).toBeVisible();

    await profile.open(seed.author);
    await profile.followButton.click();
    await expect(profile.followButton).toHaveText(`Unfollow ${seed.author}`);
    await page.goto('/?feed=following');
    await expect(home.previews).toHaveCount(1);
    await expect(home.preview(seed.title)).toBeVisible();
  });

  test('INI05 - favorita e desfavorita na lista', async ({ page, home, user: _user, signIn }) => {
    await signIn();
    await page.goto('/');
    const button = home.preview(seed.title).getByRole('button');
    await expect(button).toBeVisible();
    const count = Number(await button.innerText());
    await button.click();
    await expect(button).toHaveText(String(count + 1));
    await button.click();
    await expect(button).toHaveText(String(count));
  });

  test('INI06 - o nome do autor abre o perfil dele', async ({ page, home, profile }) => {
    await page.goto('/');
    await home.preview(seed.title).getByRole('link', { name: seed.author }).click();
    await expect(page).toHaveURL(`/profile/${seed.author}`);
    await expect(profile.name).toHaveText(seed.author);
    await expect(profile.preview(seed.title)).toBeVisible();
  });

  test('INI07 - voltar do artigo mantém a página da lista', async ({ api, page, home, articlePage, user: _user, signIn }) => {
    const { body } = await api.send('GET', '/articles');
    for (let total = body.articlesCount; total < 11; total++) await api.createArticle(buildArticle());
    await signIn();
    await page.goto('/?page=2');
    await expect(home.previews).toHaveCount(1);
    await home.previews.getByRole('heading').click();
    await expect(articlePage.title).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/?page=2');
    await expect(home.previews).toHaveCount(1);
  });

  test('INI08 - tag com símbolos filtra a lista', async ({ api, page, home, user: _user, signIn }) => {
    const tag = 'c++ & 100%';
    const { title } = await api.createArticle(buildArticle({ tagList: [tag] }));
    await signIn();
    await page.goto('/');
    await home.popularTags.filter({ hasText: tag }).click();
    await expect(home.activeTab).toHaveText(tag);
    await expect(home.previews).toHaveCount(1);
    await expect(home.preview(title)).toBeVisible();
  });
});

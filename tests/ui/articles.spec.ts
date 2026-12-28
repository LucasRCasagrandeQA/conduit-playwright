import { buildArticle, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Artigos', () => {
  test('ART01 - publica um artigo e confere na API', async ({ api, page, home, editor, articlePage, user, signIn }) => {
    const data = buildArticle({ tagList: ['playwright', 'qualidade'] });
    await signIn();
    await page.goto('/');
    await home.menuLink('New Article').click();
    await editor.fill(data);
    await editor.publishButton.click();

    await expect(articlePage.title).toHaveText(data.title);
    await expect(articlePage.content).toContainText(data.body);
    await expect(articlePage.tags).toHaveText(data.tagList);
    await expect(articlePage.banner).toContainText(user.username);
    const slug = new URL(page.url()).pathname.split('/').pop();
    expect((await api.send('GET', `/articles/${slug}`)).body.article).toMatchObject(data);
  });

  test('ART02 - mostra o erro e mantém o texto quando falta o título', async ({ page, editor, user: _user, signIn }) => {
    const data = buildArticle({ title: '' });
    await signIn();
    await page.goto('/editor');
    await editor.fill(data);
    await editor.publishButton.click();
    await expect(editor.errors).toHaveText(["title can't be blank"]);
    await expect(editor.body).toHaveValue(data.body);
    await expect(editor.publishButton).toBeEnabled();
  });

  test('ART03 - edita o próprio artigo', async ({ page, articlePage, editor, article, signIn }) => {
    await signIn();
    await articlePage.open(article.slug);
    await articlePage.editLink.click();
    await expect(editor.title).toHaveValue(article.title);
    await expect(editor.body).toHaveValue(article.body);
    await editor.body.fill('Texto revisado');
    await editor.publishButton.click();
    await expect(articlePage.content).toContainText('Texto revisado');
    await page.reload();
    await expect(articlePage.content).toContainText('Texto revisado');
  });

  test('ART04 - apaga o próprio artigo', async ({ api, page, home, articlePage, article, signIn }) => {
    await signIn();
    await articlePage.open(article.slug);
    await articlePage.deleteButton.click();
    await expect(page).toHaveURL('/');
    await expect(home.preview(seed.title)).toBeVisible();
    await expect(home.preview(article.title)).toBeHidden();
    expect((await api.send('GET', `/articles/${article.slug}`)).status).toBe(404);
  });

  test('ART05 - o editor não repete tag e permite retirar', async ({ page, editor, user: _user, signIn }) => {
    await signIn();
    await page.goto('/editor');
    for (const tag of ['um', 'dois', 'um']) {
      await editor.tagInput.fill(tag);
      await editor.tagInput.press('Enter');
    }
    await expect(editor.tags).toHaveText(['um', 'dois']);
    await editor.tags.filter({ hasText: 'um' }).locator('i').click();
    await expect(editor.tags).toHaveText(['dois']);
  });

  test('ART06 - o texto em Markdown vira página formatada', async ({ api, articlePage, user: _user, signIn }) => {
    const body = '# Título\n\nTexto em **negrito**.\n\n- item\n\n[link](https://example.com)';
    const { slug } = await api.createArticle(buildArticle({ body }));
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.content.getByRole('heading', { name: 'Título' })).toBeVisible();
    await expect(articlePage.content.locator('strong')).toHaveText('negrito');
    await expect(articlePage.content.getByText('item', { exact: true })).toBeVisible();
    await expect(articlePage.content.getByRole('link', { name: 'link' })).toHaveAttribute('href', 'https://example.com');
  });

  test('ART07 - artigo de outra pessoa não mostra editar nem apagar', async ({ articlePage, user: _user, signIn }) => {
    await signIn();
    await articlePage.open(seed.slug);
    await expect(articlePage.favoriteButton).toBeVisible();
    await expect(articlePage.editLink).toBeHidden();
    await expect(articlePage.deleteButton).toBeHidden();
  });

  test('ART08 - trocar o título e as tags leva ao novo endereço', async ({ page, articlePage, editor, article, signIn }) => {
    const title = `${article.title} revisado`;
    await signIn();
    await articlePage.open(article.slug);
    await articlePage.editLink.click();
    await expect(editor.title).toHaveValue(article.title);
    await editor.title.fill(title);
    await editor.tags.locator('i').click();
    await editor.tagInput.fill('nova');
    await editor.tagInput.press('Enter');
    await editor.publishButton.click();
    await expect(articlePage.title).toHaveText(title);
    await expect(articlePage.tags).toHaveText(['nova']);
    await expect(page).toHaveURL(`/article/${article.slug}-revisado`);
  });

  test('ART09 - a tag digitada sem Enter também é publicada', async ({ page, articlePage, editor, user: _user, signIn }) => {
    await signIn();
    await page.goto('/editor');
    await editor.fill(buildArticle({ tagList: [] }));
    await editor.tagInput.fill('pendente');
    await editor.publishButton.click();
    await expect(articlePage.tags).toHaveText(['pendente']);
  });

  test('ART10 - artigo com acento no endereço abre direto', async ({ api, articlePage, user: _user, signIn }) => {
    const { slug, title } = await api.createArticle(buildArticle({ title: 'Ação e reação' }));
    await signIn();
    await articlePage.open(slug);
    await expect(articlePage.title).toHaveText(title);
  });
});

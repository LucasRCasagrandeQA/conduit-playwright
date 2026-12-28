import { buildArticle, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('API: artigos', () => {
  test('API12 - cria e consulta um artigo', async ({ api, user }) => {
    const data = buildArticle();
    const { status, body } = await api.send('POST', '/articles', { article: data });
    expect(status).toBe(201);
    expect(body.article).toMatchObject({ ...data, favorited: false, favoritesCount: 0, author: { username: user.username } });
    expect((await api.send('GET', `/articles/${body.article.slug}`)).body.article).toEqual(body.article);
  });

  for (const field of ['title', 'description', 'body'] as const) {
    test(`API13 - recusa artigo sem ${field}`, async ({ api, user: _user }) => {
      const { status, body } = await api.send('POST', '/articles', { article: buildArticle({ [field]: '' }) });
      expect(status).toBe(422);
      expect(body.errors).toEqual({ [field]: ["can't be blank"] });
    });
  }

  test('API14 - recusa título longo demais', async ({ api, user: _user }) => {
    const { status } = await api.send('POST', '/articles', { article: buildArticle({ title: 'a'.repeat(101) }) });
    expect(status).toBe(422);
  });

  test('API15 - títulos iguais recebem endereços diferentes', async ({ api, article }) => {
    const second = await api.createArticle(buildArticle({ title: article.title }));
    expect(second.slug).not.toBe(article.slug);
  });

  test('API16 - alterar o título troca o endereço do artigo', async ({ api, article }) => {
    const title = `${article.title} revisado`;
    const { status, body } = await api.send('PUT', `/articles/${article.slug}`, { article: { title } });
    expect(status).toBe(200);
    expect(body.article).toMatchObject({ title, body: article.body, tagList: article.tagList });
    expect((await api.send('GET', `/articles/${body.article.slug}`)).status).toBe(200);
    expect((await api.send('GET', `/articles/${article.slug}`)).status).toBe(404);
  });

  test('API17 - retira todas as tags do artigo', async ({ api, article }) => {
    await api.send('PUT', `/articles/${article.slug}`, { article: { tagList: [] } });
    expect((await api.send('GET', `/articles/${article.slug}`)).body.article.tagList).toEqual([]);
  });

  test('API18 - apaga um artigo', async ({ api, article }) => {
    expect((await api.send('DELETE', `/articles/${article.slug}`)).status).toBe(204);
    expect((await api.send('GET', `/articles/${article.slug}`)).status).toBe(404);
    expect((await api.send('DELETE', `/articles/${article.slug}`)).status).toBe(404);
  });

  test('API19 - filtra por autor e por tag', async ({ api, article, user }) => {
    for (const filter of [`author=${user.username}`, `tag=${article.tagList[0]}`]) {
      const { body } = await api.send('GET', `/articles?${filter}`);
      expect(body.articles.map(({ slug }) => slug), filter).toEqual([article.slug]);
      expect(body.articlesCount, filter).toBe(1);
    }
  });

  test('API20 - filtro sem resultado devolve lista vazia', async ({ api }) => {
    const { status, body } = await api.send('GET', '/articles?tag=tag-que-nao-existe');
    expect(status).toBe(200);
    expect(body).toEqual({ articles: [], articlesCount: 0 });
  });

  test('API21 - as páginas não repetem artigos e somam o total', async ({ api, article: _article }) => {
    const { body: all } = await api.send('GET', '/articles?limit=100');
    const slugs: string[] = [];
    for (let offset = 0; offset < all.articlesCount; offset += 2) {
      const { body } = await api.send('GET', `/articles?limit=2&offset=${offset}`);
      expect(body.articlesCount).toBe(all.articlesCount);
      slugs.push(...body.articles.map(({ slug }) => slug));
    }
    expect(slugs).toEqual(all.articles.map(({ slug }) => slug));
    expect(new Set(slugs).size).toBe(all.articlesCount);
  });

  test('API22 - recusa limite que não é número', async ({ api }) => {
    expect((await api.send('GET', '/articles?limit=abc')).status).toBe(422);
  });

  test('API23 - a lista não traz o texto completo', async ({ api }) => {
    const { body } = await api.send('GET', `/articles?author=${seed.author}`);
    expect(body.articles).toHaveLength(1);
    expect(body.articles[0]).not.toHaveProperty('body');
  });

  test('API24 - a tag do artigo novo entra na lista de tags', async ({ api, article }) => {
    expect((await api.send('GET', '/tags')).body.tags).toContain(article.tagList[0]);
  });

  test('API37 - editar só o texto mantém o endereço e a data de criação', async ({ api, article }) => {
    const { body } = await api.send('PUT', `/articles/${article.slug}`, { article: { body: 'Texto revisado' } });
    expect(body.article).toEqual({ ...article, body: 'Texto revisado', updatedAt: expect.any(String) });
    expect(Date.parse(body.article.updatedAt)).toBeGreaterThan(Date.parse(article.updatedAt));
  });

  test('API38 - os artigos mais recentes vêm primeiro', async ({ api, user, article }) => {
    const newer = await api.createArticle(buildArticle());
    const { body } = await api.send('GET', `/articles?author=${user.username}`);
    expect(body.articles.map(({ slug }) => slug)).toEqual([newer.slug, article.slug]);
  });

  test('API39 - aceita título no tamanho máximo', async ({ api, user: _user }) => {
    const title = 'a'.repeat(100);
    expect((await api.createArticle(buildArticle({ title }))).title).toBe(title);
  });

  test('API40 - combina os filtros de autor e de tag', async ({ api, user, article }) => {
    const [tag] = article.tagList;
    await api.createArticle(buildArticle());
    expect((await api.send('GET', `/articles?author=${user.username}&tag=${tag}`)).body.articlesCount).toBe(1);
    expect((await api.send('GET', `/articles?author=${seed.author}&tag=${tag}`)).body.articlesCount).toBe(0);
  });

  test('API41 - guarda e filtra texto com aspas, acento e símbolos', async ({ api, user: _user }) => {
    const data = buildArticle({ title: `D'água "100%"; é ótima & <nova>`, tagList: [`d'água & 100%`] });
    const { slug } = await api.createArticle(data);
    expect((await api.send('GET', `/articles/${encodeURIComponent(slug)}`)).body.article).toMatchObject(data);
    const { body } = await api.send('GET', `/articles?${new URLSearchParams({ tag: data.tagList[0] })}`);
    expect(body.articles.map((found) => found.slug)).toEqual([slug]);
  });

  test('API42 - apagar o artigo remove os comentários e o favorito', async ({ api, user, article }) => {
    await api.createComment(article.slug, 'Comentário');
    await api.send('POST', `/articles/${article.slug}/favorite`);
    await api.send('DELETE', `/articles/${article.slug}`);
    expect((await api.send('GET', `/articles/${article.slug}/comments`)).status).toBe(404);
    expect((await api.send('GET', `/articles?favorited=${user.username}`)).body.articlesCount).toBe(0);
  });
});

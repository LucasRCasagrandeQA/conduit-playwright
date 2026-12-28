import { buildArticle, buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('API: comentários, favoritos e seguidores', () => {
  test('API25 - comenta, e o visitante lê o comentário', async ({ api, user }) => {
    const comment = await api.createComment(seed.slug, 'Ótimo artigo');
    expect(comment).toMatchObject({ body: 'Ótimo artigo', author: { username: user.username } });
    const { body } = await api.send('GET', `/articles/${seed.slug}/comments`);
    expect(body.comments.map(({ id }) => id)).toContain(comment.id);
  });

  test('API26 - apagar um comentário mantém os outros', async ({ api, article }) => {
    const first = await api.createComment(article.slug, 'Primeiro');
    const second = await api.createComment(article.slug, 'Segundo');
    expect((await api.send('DELETE', `/articles/${article.slug}/comments/${first.id}`)).status).toBe(204);
    const { body } = await api.send('GET', `/articles/${article.slug}/comments`);
    expect(body.comments.map(({ id }) => id)).toEqual([second.id]);
  });

  for (const [name, text] of [['vazio', ''], ['com mais de 3000 letras', 'a'.repeat(3001)]]) {
    test(`API27 - recusa comentário ${name}`, async ({ api, article }) => {
      const { status } = await api.send('POST', `/articles/${article.slug}/comments`, { comment: { body: text } });
      expect(status).toBe(422);
    });
  }

  test('API28 - comentário só é apagado pelo artigo a que pertence', async ({ api, article }) => {
    const comment = await api.createComment(article.slug, 'Comentário');
    expect((await api.send('DELETE', `/articles/${seed.slug}/comments/${comment.id}`)).status).toBe(404);
    expect((await api.send('GET', `/articles/${article.slug}/comments`)).body.comments).toHaveLength(1);
  });

  test('API29 - favoritar duas vezes conta uma só', async ({ api, article }) => {
    for (let time = 1; time <= 2; time++) {
      const { body } = await api.send('POST', `/articles/${article.slug}/favorite`);
      expect(body.article).toMatchObject({ favorited: true, favoritesCount: 1 });
    }
    for (let time = 1; time <= 2; time++) {
      const { body } = await api.send('DELETE', `/articles/${article.slug}/favorite`);
      expect(body.article).toMatchObject({ favorited: false, favoritesCount: 0 });
    }
  });

  test('API30 - filtra os artigos favoritos de uma pessoa', async ({ api, user, article }) => {
    await api.send('POST', `/articles/${article.slug}/favorite`);
    const { body } = await api.send('GET', `/articles?favorited=${user.username}`);
    expect(body.articles.map(({ slug }) => slug)).toEqual([article.slug]);
  });

  test('API31 - o feed traz só os artigos de quem a conta segue', async ({ api, user: author, article }) => {
    await api.register(buildUser());
    await api.createArticle(buildArticle());
    expect((await api.send('GET', '/articles/feed')).body.articles).toEqual([]);

    const followed = await api.send('POST', `/profiles/${author.username}/follow`);
    expect(followed.body.profile).toMatchObject({ username: author.username, following: true });
    const { body } = await api.send('GET', '/articles/feed');
    expect(body.articles.map(({ slug }) => slug)).toEqual([article.slug]);

    await api.send('DELETE', `/profiles/${author.username}/follow`);
    expect((await api.send('GET', '/articles/feed')).body.articles).toEqual([]);
  });

  test('API32 - seguir ou favoritar o que não existe responde 404', async ({ api, user: _user }) => {
    expect((await api.send('POST', `/profiles/${buildUser().username}/follow`)).status).toBe(404);
    expect((await api.send('POST', '/articles/artigo-que-nao-existe/favorite')).status).toBe(404);
    expect((await api.send('POST', '/articles/artigo-que-nao-existe/comments', { comment: { body: 'Oi' } })).status).toBe(404);
  });
});

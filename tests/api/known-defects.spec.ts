import { buildArticle, buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// Cada teste descreve o comportamento correto, que o sistema ainda não tem.
// test.fail() vem logo antes da verificação: uma falha na preparação continua sendo falha,
// e o teste avisa quando o defeito for corrigido.
test.describe('API: defeitos conhecidos', () => {
  for (const [id, field] of [['D01', 'username'], ['D02', 'email']] as const) {
    test(`${id} - a edição da conta recusa ${field} de outra pessoa`, async ({ api, user: victim }) => {
      await api.register(buildUser());
      const { status } = await api.send('PUT', '/user', { user: { [field]: victim[field] } });
      test.fail(true, 'O cadastro recusa a repetição, mas a edição aceita');
      expect(status).toBe(409);
    });
  }

  test('D03 - a edição recusa título vazio', async ({ api, article }) => {
    const { status } = await api.send('PUT', `/articles/${article.slug}`, { article: { title: '' } });
    test.fail(true, 'O artigo fica sem endereço: não abre, não edita e não apaga mais');
    expect(status).toBe(422);
  });

  test('D04 - o cadastro de artigo recusa título só com espaços', async ({ api, user: _user }) => {
    const { status } = await api.send('POST', '/articles', { article: buildArticle({ title: '   ' }) });
    test.fail(true, 'O artigo é criado sem endereço');
    expect(status).toBe(422);
  });

  test('D05 - o cadastro recusa nome só com espaços', async ({ api }) => {
    const { status } = await api.send('POST', '/users', { user: { ...buildUser(), username: '   ' } });
    test.fail(true, 'A conta é criada com nome em branco');
    expect(status).toBe(422);
  });

  test('D06 - recusa comentário só com espaços', async ({ api, user: _user }) => {
    const { status } = await api.send('POST', `/articles/${seed.slug}/comments`, { comment: { body: '   ' } });
    test.fail(true, 'O comentário em branco é publicado');
    expect(status).toBe(422);
  });

  test('D07 - o mesmo e-mail em maiúsculas não cria outra conta', async ({ api, user }) => {
    const { status } = await api.send('POST', '/users', { user: { ...buildUser(), email: user.email.toUpperCase() } });
    test.fail(true, 'O e-mail em maiúsculas é tratado como outro');
    expect(status).toBe(409);
  });

  for (const query of ['limit=-1', 'offset=-1']) {
    test(`D08 - a lista recusa ${query}`, async ({ api }) => {
      const { status } = await api.send('GET', `/articles?${query}`);
      test.fail(true, 'A API responde 200 e deixa artigos de fora');
      expect(status).toBe(422);
    });
  }

  test('D09 - tags repetidas ou vazias são descartadas', async ({ api, user: _user }) => {
    const article = await api.createArticle(buildArticle({ tagList: ['qa', 'qa', ''] }));
    test.fail(true, 'A API grava a tag repetida e a vazia');
    expect(article.tagList).toEqual(['qa']);
  });

  for (const field of ['description', 'body']) {
    test(`D22 - a edição recusa ${field} vazio`, async ({ api, article }) => {
      const { status } = await api.send('PUT', `/articles/${article.slug}`, { article: { [field]: '' } });
      test.fail(true, 'O cadastro recusa o campo vazio, mas a edição aceita');
      expect(status).toBe(422);
    });
  }
});

import { randomUUID } from 'node:crypto';
import { buildUser, seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('API: conta', () => {
  test('API01 - cadastra e consulta a própria conta', async ({ api, user }) => {
    const { status, body } = await api.send('GET', '/user');
    expect(status).toBe(200);
    expect(body.user).toEqual({ username: user.username, email: user.email, token: api.token, bio: null, image: null });
  });

  for (const field of ['username', 'email', 'password'] as const) {
    test(`API02 - recusa cadastro sem ${field}`, async ({ api }) => {
      const { status, body } = await api.send('POST', '/users', { user: { ...buildUser(), [field]: '' } });
      expect(status).toBe(422);
      expect(body.errors).toEqual({ [field]: ["can't be blank"] });
    });
  }

  test('API03 - recusa cadastro com e-mail mal formado', async ({ api }) => {
    const { status, body } = await api.send('POST', '/users', { user: { ...buildUser(), email: 'sem-arroba' } });
    expect(status).toBe(422);
    expect(body.errors).toEqual({ email: ['is invalid'] });
  });

  for (const field of ['username', 'email'] as const) {
    test(`API04 - recusa cadastro com ${field} de outra conta`, async ({ api, user }) => {
      const { status, body } = await api.send('POST', '/users', { user: { ...buildUser(), [field]: user[field] } });
      expect(status).toBe(409);
      expect(body.errors).toEqual({ [field]: ['has already been taken'] });
    });
  }

  test('API05 - entra com e-mail e senha corretos', async ({ api, user }) => {
    const { status, body } = await api.send('POST', '/users/login', { user });
    expect(status).toBe(200);
    expect(body.user.username).toBe(user.username);
  });

  test('API06 - senha errada e e-mail desconhecido dão a mesma resposta', async ({ api, user }) => {
    const wrongPassword = await api.send('POST', '/users/login', { user: { ...user, password: randomUUID() } });
    const unknownEmail = await api.send('POST', '/users/login', { user: buildUser() });
    expect(wrongPassword).toEqual({ status: 401, body: { errors: { credentials: ['invalid'] } } });
    expect(unknownEmail).toEqual(wrongPassword);
  });

  test('API07 - altera os dados da conta e mantém o que não foi enviado', async ({ api, user }) => {
    const changes = { bio: 'Analista de Qualidade', image: 'https://example.com/foto.png' };
    expect((await api.send('PUT', '/user', { user: changes })).status).toBe(200);
    const { body } = await api.send('GET', '/user');
    expect(body.user).toMatchObject({ ...changes, username: user.username, email: user.email });
  });

  test('API08 - recusa trocar o e-mail por um mal formado', async ({ api, user }) => {
    const { status, body } = await api.send('PUT', '/user', { user: { email: 'sem-arroba' } });
    expect(status).toBe(422);
    expect(body.errors).toEqual({ email: ['is invalid'] });
    expect((await api.send('GET', '/user')).body.user.email).toBe(user.email);
  });

  test('API09 - depois da troca de senha só a nova entra', async ({ api, user }) => {
    const password = randomUUID();
    expect((await api.send('PUT', '/user', { user: { password } })).status).toBe(200);
    expect((await api.send('POST', '/users/login', { user })).status).toBe(401);
    expect((await api.send('POST', '/users/login', { user: { ...user, password } })).status).toBe(200);
  });

  test('API10 - consulta o perfil público sem login', async ({ api }) => {
    const { status, body } = await api.send('GET', `/profiles/${seed.author}`);
    expect(status).toBe(200);
    expect(body.profile).toMatchObject({ username: seed.author, following: false });
    expect(body.profile).not.toHaveProperty('email');
  });

  test('API11 - perfil inexistente responde 404', async ({ api }) => {
    expect((await api.send('GET', `/profiles/${buildUser().username}`)).status).toBe(404);
  });

  test('API33 - trocar o nome leva junto o perfil e os artigos', async ({ api, user, article }) => {
    const { username } = buildUser();
    expect((await api.send('PUT', '/user', { user: { username } })).status).toBe(200);
    expect((await api.send('GET', `/profiles/${username}`)).status).toBe(200);
    expect((await api.send('GET', `/profiles/${user.username}`)).status).toBe(404);
    expect((await api.send('GET', `/articles/${article.slug}`)).body.article.author.username).toBe(username);
  });

  for (const [field, limit] of [['username', 60], ['bio', 400]] as const) {
    test(`API34 - recusa ${field} longo demais`, async ({ api, user: _user }) => {
      const { status } = await api.send('PUT', '/user', { user: { [field]: 'a'.repeat(limit + 1) } });
      expect(status).toBe(422);
    });
  }

  test('API35 - apagar a biografia deixa o campo sem valor', async ({ api, user: _user }) => {
    await api.send('PUT', '/user', { user: { bio: 'Temporária' } });
    await api.send('PUT', '/user', { user: { bio: '' } });
    expect((await api.send('GET', '/user')).body.user.bio).toBeNull();
  });

  test('API36 - rota desconhecida responde 404 e método não aceito responde 405', async ({ api }) => {
    expect((await api.send('GET', '/rota-que-nao-existe')).status).toBe(404);
    expect((await api.send('PATCH', '/user', {})).status).toBe(405);
  });
});

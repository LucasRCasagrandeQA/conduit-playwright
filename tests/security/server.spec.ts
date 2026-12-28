import { apiUrl } from '../../src/api-client';
import { buildUser } from '../../src/data';
import { expect, test } from '../../src/fixtures';

test.describe('Segurança: servidor', () => {
  for (const url of ['https://demo.realworld.show/', `${apiUrl}/tags`]) {
    test(`SEG12 - ${url} força HTTPS`, async ({ request }) => {
      const response = await request.get(url.replace('https:', 'http:'), { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe(url);
    });
  }

  test('SEG13 - o site impede que o navegador adivinhe o tipo do arquivo', async ({ request }) => {
    expect((await request.get('/')).headers()['x-content-type-options']).toBe('nosniff');
  });

  test('SEG14 - a senha não volta em nenhuma resposta da conta', async ({ api }) => {
    const user = buildUser();
    for (const [method, path] of [['POST', '/users'], ['POST', '/users/login'], ['GET', '/user']]) {
      const { status, body } = await api.send(method, path, method === 'POST' ? { user } : undefined);
      expect(status, `${method} ${path}`).toBeLessThan(300);
      expect(JSON.stringify(body), `${method} ${path}`).not.toContain(user.password);
      api.token = body.user.token;
    }
  });

  test('SEG15 - corpo inválido responde 422 sem expor detalhes internos', async ({ request }) => {
    const response = await request.post(`${apiUrl}/users`, { data: '{', headers: { 'Content-Type': 'application/json' } });
    expect(response.status()).toBe(422);
    expect(await response.text()).not.toMatch(/traceback|exception|\.py/i);
  });
});

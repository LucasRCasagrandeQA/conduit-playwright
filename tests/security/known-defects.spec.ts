import { apiUrl } from '../../src/api-client';
import { buildUser } from '../../src/data';
import { expect, test } from '../../src/fixtures';

// Mesma regra de tests/api/known-defects.spec.ts.
test.describe('Segurança: defeitos conhecidos', () => {
  test('D17 - o cadastro recusa senha de um caractere', async ({ api }) => {
    const { status } = await api.send('POST', '/users', { user: { ...buildUser(), password: 'a' } });
    test.fail(true, 'A conta é criada com a senha "a"');
    expect(status).toBe(422);
  });

  test('D18 - a API libera só a origem do próprio site', async ({ request }) => {
    const response = await request.get(`${apiUrl}/tags`, { headers: { Origin: 'https://site-desconhecido.example' } });
    expect(response.status()).toBe(200);
    test.fail(true, 'A API repete qualquer origem e ainda permite credenciais');
    expect(response.headers()['access-control-allow-origin']).not.toBe('https://site-desconhecido.example');
  });

  for (const header of ['strict-transport-security', 'content-security-policy']) {
    test(`D19 - o site envia o cabeçalho ${header}`, async ({ request }) => {
      const headers = (await request.get('/')).headers();
      expect(headers['content-type']).toContain('text/html');
      test.fail(true, 'O cabeçalho não é enviado');
      expect(headers).toHaveProperty(header);
    });
  }

  test('D20 - o site não pode ser aberto dentro de outro', async ({ request }) => {
    const headers = (await request.get('/')).headers();
    expect(headers['content-type']).toContain('text/html');
    test.fail(true, 'Sem X-Frame-Options nem frame-ancestors, outro site pode cobrir os botões e roubar cliques');
    expect(headers['x-frame-options'] ?? headers['content-security-policy'] ?? '').toMatch(/deny|sameorigin|frame-ancestors/i);
  });

  test('D21 - contas criadas no mesmo segundo recebem tokens diferentes', async ({ request }) => {
    let tokens: string[] = [];
    // Repete até os dois cadastros caírem no mesmo segundo do servidor.
    await expect(async () => {
      const responses = await Promise.all(
        [buildUser(), buildUser()].map((user) => request.post(`${apiUrl}/users`, { data: { user } })),
      );
      expect(responses.map((response) => response.status())).toEqual([201, 201]);
      const [first, second] = responses.map((response) => response.headers().date);
      expect(first).toBe(second);
      tokens = await Promise.all(responses.map(async (response) => (await response.json()).user.token));
    }).toPass();
    test.fail(true, 'As duas contas recebem o mesmo token, e uma passa a agir como a outra');
    expect(tokens[0]).not.toBe(tokens[1]);
  });
});

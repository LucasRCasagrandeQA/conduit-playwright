import { apiUrl } from '../../src/api-client';
import { buildUser, seed } from '../../src/data';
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

  for (const [name, copy] of [['espaço no fim', `${seed.author} `], ['caractere invisível', `${seed.author}\u200b`]]) {
    test(`D30 - o cadastro recusa nome igual ao de outra pessoa com ${name}`, async ({ api }) => {
      const { status } = await api.send('POST', '/users', { user: { ...buildUser(), username: copy } });
      test.fail(true, 'A conta é criada e aparece na tela com o mesmo nome da original');
      expect([409, 422]).toContain(status);
    });
  }

  test('D31 - sair da conta invalida o token no servidor', async ({ api, page, settings, user: _user, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await settings.logoutButton.click();
    await expect(settings.menuLink('Sign in')).toBeVisible();
    const { status } = await api.send('GET', '/user');
    test.fail(true, 'A tela só apaga o token do navegador: quem tiver uma cópia continua dentro da conta');
    expect(status).toBe(401);
  });

  for (const [field, change] of [['a senha', { password: 'Nova-senha-123' }], ['o e-mail', { email: buildUser().email }]] as const) {
    test(`D32 - trocar ${field} exige a senha atual`, async ({ api, user: _user }) => {
      const { status } = await api.send('PUT', '/user', { user: change });
      test.fail(true, 'A troca é aceita só com o token: uma sessão aberta basta para tomar a conta');
      expect([401, 403, 422]).toContain(status);
    });
  }

  test('D33 - os dados da conta não ficam em cache', async ({ api, request, user: _user }) => {
    const response = await request.get(`${apiUrl}/user`, { headers: { Authorization: `Token ${api.token}` } });
    expect(response.status()).toBe(200);
    test.fail(true, 'A resposta com e-mail e token não envia Cache-Control');
    expect(response.headers()['cache-control'] ?? '').toContain('no-store');
  });

  test('D34 - a API envia o cabeçalho X-Content-Type-Options', async ({ request }) => {
    const headers = (await request.get(`${apiUrl}/tags`)).headers();
    expect(headers['content-type']).toContain('application/json');
    test.fail(true, 'O site envia, mas a API não');
    expect(headers['x-content-type-options']).toBe('nosniff');
  });
});

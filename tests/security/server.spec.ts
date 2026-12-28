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

  test('SEG27 - a senha é enviada só no corpo e para a própria API', async ({ page, auth, user }) => {
    const urls: string[] = [];
    const withPassword: string[] = [];
    page.on('request', (request) => {
      urls.push(request.url());
      if (request.postData()?.includes(user.password)) withPassword.push(request.url());
    });
    await page.goto('/login');
    await expect(page.getByPlaceholder('Password')).toHaveAttribute('type', 'password');
    await auth.login(user);
    await expect(auth.menuLink(user.username)).toBeVisible();
    expect(withPassword).toEqual([`${apiUrl}/users/login`]);
    expect(urls.filter((url) => url.includes(user.password))).toEqual([]);
  });

  test('SEG28 - a tela de configurações não traz a senha preenchida', async ({ page, settings, user, signIn }) => {
    await signIn();
    await page.goto('/settings');
    await expect(settings.email).toHaveValue(user.email);
    await expect(settings.password).toHaveValue('');
    await expect(settings.password).toHaveAttribute('type', 'password');
  });

  test('SEG29 - o login recusa campos que não são texto', async ({ api, user }) => {
    for (const value of [true, 1, [user.password], { valor: user.password }]) {
      const { status } = await api.send('POST', '/users/login', { user: { email: user.email, password: value } });
      expect(status, JSON.stringify(value)).toBe(422);
    }
  });

  test('SEG30 - as respostas não mostram versão do servidor nem criam cookie', async ({ request }) => {
    for (const url of ['/', `${apiUrl}/tags`, `${apiUrl}/rota-que-nao-existe`]) {
      const headers = (await request.get(url)).headers();
      expect(headers.server ?? '', url).not.toMatch(/\d/);
      expect(headers, url).not.toHaveProperty('x-powered-by');
      expect(headers, url).not.toHaveProperty('set-cookie');
    }
  });
});

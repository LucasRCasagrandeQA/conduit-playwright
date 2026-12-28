import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { seed } from '../../src/data';
import { expect, test } from '../../src/fixtures';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const ids = async (axe: AxeBuilder) => (await axe.analyze()).violations.map(({ id }) => id);

/** Regras que falham em quase todas as telas: cada uma tem o próprio teste de defeito, no fim. */
const knownRules = ['html-has-lang', 'color-contrast', 'image-alt', 'link-name'];

const expectNoNewViolations = async (page: Page) =>
  expect(await ids(new AxeBuilder({ page }).withTags(wcag).disableRules(knownRules))).toEqual([]);

test.describe('Acessibilidade', () => {
  for (const path of ['/', '/login', '/register', `/article/${seed.slug}`, `/profile/${seed.author}`]) {
    test(`ACE01 - ${path} não tem falha WCAG além das conhecidas`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1, h4').filter({ visible: true }).first()).toBeVisible();
      await expectNoNewViolations(page);
    });
  }

  for (const path of ['/editor', '/settings']) {
    test(`ACE02 - ${path} não tem falha WCAG além das conhecidas`, async ({ page, user: _user, signIn }) => {
      await signIn();
      await page.goto(path);
      await expect(page.getByRole('textbox').first()).toBeVisible();
      await expectNoNewViolations(page);
    });
  }

  test('ACE03 - entra na conta usando só o teclado', async ({ page, auth, user }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Email').focus();
    await page.keyboard.type(user.email);
    await page.keyboard.press('Tab');
    await page.keyboard.type(user.password);
    await page.keyboard.press('Tab');
    await expect(auth.signInButton).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(auth.menuLink(user.username)).toBeVisible();
  });
});

// Mesma regra de tests/api/known-defects.spec.ts.
test.describe('Acessibilidade: defeitos conhecidos', () => {
  for (const [id, title, rules, reason] of [
    ['D26', 'a página informa o idioma', ['html-has-lang'], 'Falta o atributo lang: o leitor de tela pode usar a pronúncia errada'],
    ['D27', 'o texto tem contraste suficiente', ['color-contrast'], 'Menu, datas e botões têm texto claro demais sobre o fundo'],
    ['D28', 'as fotos dos autores têm texto alternativo', ['image-alt', 'link-name'], 'A foto e o link em volta dela não têm nome'],
  ] as const) {
    test(`${id} - ${title}`, async ({ page, home }) => {
      await page.goto('/');
      await expect(home.preview(seed.title)).toBeVisible();
      const violations = await ids(new AxeBuilder({ page }).withRules([...rules]));
      test.fail(true, reason);
      expect(violations).toEqual([]);
    });
  }

  test('D29 - o título da aba identifica o artigo aberto', async ({ page, articlePage }) => {
    await articlePage.open(seed.slug);
    await expect(articlePage.title).toHaveText(seed.title);
    test.fail(true, 'A aba mostra só "Conduit" em todas as telas');
    expect(await page.title()).toContain(seed.title);
  });
});

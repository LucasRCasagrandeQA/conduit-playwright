import { test as base, expect } from '@playwright/test';
import { type Article, ApiClient } from './api-client';
import { buildArticle, buildUser, type User } from './data';
import { ArticlePage } from './pages/article-page';
import { AuthPage } from './pages/auth-page';
import { EditorPage } from './pages/editor-page';
import { HomePage } from './pages/home-page';
import { ProfilePage } from './pages/profile-page';
import { SettingsPage } from './pages/settings-page';

type Fixtures = {
  api: ApiClient;
  /** Conta cadastrada pela API, em uma base só dela. O navegador continua sem sessão. */
  user: User;
  /** Artigo da conta `user`. */
  article: Article;
  /** Abre a sessão atual da API no navegador, sem passar pela tela de login. */
  signIn: () => Promise<void>;
  home: HomePage;
  auth: AuthPage;
  editor: EditorPage;
  articlePage: ArticlePage;
  profile: ProfilePage;
  settings: SettingsPage;
};

// Não há limpeza: cada base é isolada e a própria demo a descarta.
export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => use(new ApiClient(request)),

  user: async ({ api }, use) => {
    const user = buildUser();
    await api.register(user);
    await use(user);
  },

  article: async ({ api, user: _user }, use) => use(await api.createArticle(buildArticle())),

  signIn: async ({ api, context, baseURL }, use) =>
    use(async () => {
      const localStorage = [{ name: 'jwtToken', value: api.token! }];
      await context.setStorageState({ cookies: [], origins: [{ origin: baseURL!, localStorage }] });
    }),

  home: async ({ page }, use) => use(new HomePage(page)),
  auth: async ({ page }, use) => use(new AuthPage(page)),
  editor: async ({ page }, use) => use(new EditorPage(page)),
  articlePage: async ({ page }, use) => use(new ArticlePage(page)),
  profile: async ({ page }, use) => use(new ProfilePage(page)),
  settings: async ({ page }, use) => use(new SettingsPage(page)),
});

export { expect };

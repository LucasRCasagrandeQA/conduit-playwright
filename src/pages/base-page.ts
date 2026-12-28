import type { Page } from '@playwright/test';

/** Menu, erros e lista de artigos: partes comuns a várias telas. */
export class BasePage {
  readonly menu;
  readonly errors;
  readonly previews;
  readonly emptyList;

  constructor(readonly page: Page) {
    this.menu = page.getByRole('navigation').filter({ has: page.getByRole('link', { name: 'Conduit' }) });
    this.errors = page.locator('.error-messages li');
    this.previews = page.locator('.article-preview').filter({ has: page.getByRole('heading') });
    this.emptyList = page.getByText('No articles are here... yet.');
  }

  menuLink(name: string) {
    return this.menu.getByRole('link', { name });
  }

  preview(title: string) {
    return this.previews.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) });
  }
}

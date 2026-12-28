import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class HomePage extends BasePage {
  readonly globalFeed;
  readonly yourFeed;
  readonly loading;
  readonly popularTags;
  readonly activeTab;

  constructor(page: Page) {
    super(page);
    const tabs = page.locator('.feed-toggle');
    this.globalFeed = tabs.getByText('Global Feed');
    this.yourFeed = tabs.getByText('Your Feed');
    // A aba da tag fica sempre marcada como ativa, só que escondida quando não há filtro.
    this.activeTab = tabs.locator('.active').filter({ visible: true });
    this.loading = page.getByText('Loading articles...');
    this.popularTags = page.locator('.sidebar .tag-list a');
  }

  pageButton(number: number) {
    return this.page.locator('.pagination').getByRole('button', { name: String(number), exact: true });
  }
}

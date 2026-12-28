import type { Page } from '@playwright/test';
import type { ArticleData } from '../data';
import { BasePage } from './base-page';

export class EditorPage extends BasePage {
  readonly title;
  readonly description;
  readonly body;
  readonly tagInput;
  readonly tags;
  readonly publishButton;

  constructor(page: Page) {
    super(page);
    this.title = page.getByPlaceholder('Article Title');
    this.description = page.getByPlaceholder("What's this article about?");
    this.body = page.getByPlaceholder('Write your article (in markdown)');
    this.tagInput = page.getByPlaceholder('Enter tags');
    this.tags = page.locator('.tag-list .tag-pill');
    this.publishButton = page.getByRole('button', { name: 'Publish Article' });
  }

  async fill(article: ArticleData) {
    await this.title.fill(article.title);
    await this.description.fill(article.description);
    await this.body.fill(article.body);
    for (const tag of article.tagList) {
      await this.tagInput.fill(tag);
      await this.tagInput.press('Enter');
    }
  }
}

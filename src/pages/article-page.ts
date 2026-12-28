import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class ArticlePage extends BasePage {
  readonly banner;
  readonly title;
  readonly content;
  readonly tags;
  readonly editLink;
  readonly deleteButton;
  readonly favoriteButton;
  readonly followButton;
  readonly commentInput;
  readonly comments;

  constructor(page: Page) {
    super(page);
    // Os mesmos botões se repetem no fim do artigo: os testes usam os do topo.
    this.banner = page.locator('.banner');
    this.title = this.banner.getByRole('heading');
    this.content = page.locator('.article-content');
    this.tags = this.content.locator('.tag-pill');
    this.editLink = this.banner.getByRole('link', { name: 'Edit Article' });
    this.deleteButton = this.banner.getByRole('button', { name: 'Delete Article' });
    this.favoriteButton = this.banner.getByRole('button', { name: /Favorite Article/i });
    this.followButton = this.banner.getByRole('button', { name: /follow/i });
    this.commentInput = page.getByPlaceholder('Write a comment...');
    this.comments = page.locator('app-article-comment');
  }

  async open(slug: string) {
    await this.page.goto(`/article/${slug}`);
  }

  comment(text: string) {
    return this.comments.filter({ hasText: text });
  }

  async postComment(text: string) {
    await this.commentInput.fill(text);
    await this.page.getByRole('button', { name: 'Post Comment' }).click();
  }

  async deleteComment(text: string) {
    await this.comment(text).locator('.ion-trash-a').click();
  }
}

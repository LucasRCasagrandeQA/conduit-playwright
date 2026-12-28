import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class ProfilePage extends BasePage {
  readonly name;
  readonly bio;
  readonly picture;
  readonly followButton;
  readonly settingsLink;
  readonly favoritesTab;

  constructor(page: Page) {
    super(page);
    const info = page.locator('.user-info');
    this.name = info.getByRole('heading');
    this.bio = info.getByRole('paragraph');
    this.picture = info.getByRole('img');
    this.followButton = info.getByRole('button', { name: /follow/i });
    this.settingsLink = info.getByRole('link', { name: 'Edit Profile Settings' });
    this.favoritesTab = page.getByRole('link', { name: 'Favorited Posts' });
  }

  async open(username: string) {
    await this.page.goto(`/profile/${username}`);
  }
}

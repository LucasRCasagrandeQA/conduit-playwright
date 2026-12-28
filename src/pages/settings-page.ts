import type { Page } from '@playwright/test';
import { BasePage } from './base-page';

export class SettingsPage extends BasePage {
  readonly username;
  readonly bio;
  readonly email;
  readonly password;
  readonly updateButton;
  readonly logoutButton;

  constructor(page: Page) {
    super(page);
    this.username = page.getByPlaceholder('Username');
    this.bio = page.getByPlaceholder('Short bio about you');
    this.email = page.getByPlaceholder('Email');
    this.password = page.getByPlaceholder('New Password');
    this.updateButton = page.getByRole('button', { name: 'Update Settings' });
    this.logoutButton = page.getByRole('button', { name: 'Or click here to logout.' });
  }
}

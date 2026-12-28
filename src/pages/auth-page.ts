import type { Page } from '@playwright/test';
import type { User } from '../data';
import { BasePage } from './base-page';

/** Login e cadastro. */
export class AuthPage extends BasePage {
  readonly signInTitle;
  readonly signInButton;
  readonly signUpButton;

  constructor(page: Page) {
    super(page);
    this.signInTitle = page.getByRole('heading', { name: 'Sign in' });
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.signUpButton = page.getByRole('button', { name: 'Sign up' });
  }

  async login({ email, password }: Pick<User, 'email' | 'password'>) {
    await this.page.getByPlaceholder('Email').fill(email);
    await this.page.getByPlaceholder('Password').fill(password);
    await this.signInButton.click();
  }

  async register(user: User) {
    await this.page.getByPlaceholder('Username').fill(user.username);
    await this.page.getByPlaceholder('Email').fill(user.email);
    await this.page.getByPlaceholder('Password').fill(user.password);
    await this.signUpButton.click();
  }
}

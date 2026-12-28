import { setTimeout as wait } from 'node:timers/promises';
import { expect, type APIRequestContext } from '@playwright/test';
import type { ArticleData, User } from './data';

export const apiUrl = 'https://api.realworld.show/api';

export type Profile = { username: string; bio: string | null; image: string | null; following: boolean };
export type Article = ArticleData & { slug: string; favorited: boolean; favoritesCount: number; createdAt: string; updatedAt: string; author: Profile };
export type Comment = { id: number; body: string; author: Profile };

type ApiBody = {
  user: { username: string; email: string; token: string; bio: string | null; image: string | null };
  profile: Profile;
  article: Article;
  articles: Article[];
  articlesCount: number;
  comment: Comment;
  comments: Comment[];
  tags: string[];
  errors: Record<string, string[]>;
};

/**
 * Age como a última conta que entrou. A demo cria uma base isolada por cadastro e mantém um só token ativo nela:
 * cadastrar com um token já ativo põe a conta nova na mesma base, e entrar com outra conta invalida o token anterior.
 */
export class ApiClient {
  token: string | null = null;

  constructor(private readonly request: APIRequestContext) {}

  async send(method: string, path: string, data?: unknown, token = this.token) {
    const send = () =>
      this.request.fetch(apiUrl + path, { method, data, headers: token ? { Authorization: `Token ${token}` } : {} });
    let response = await send();
    // 429 é o limite de chamadas da demo: o pedido não foi processado, então repetir é seguro.
    for (let attempt = 1; response.status() === 429 && attempt <= 5; attempt++) {
      await wait(attempt * 500);
      response = await send();
    }
    const text = await response.text();
    return { status: response.status(), body: (text ? JSON.parse(text) : {}) as ApiBody };
  }

  /** Para preparar o teste: falha se a resposta não for de sucesso. */
  private async must(method: string, path: string, data?: unknown) {
    const { status, body } = await this.send(method, path, data);
    expect(status, `${method} ${path}`).toBeLessThan(300);
    return body;
  }

  async register(user: User) {
    this.token = (await this.must('POST', '/users', { user })).user.token;
  }

  async login({ email, password }: User) {
    this.token = (await this.must('POST', '/users/login', { user: { email, password } })).user.token;
  }

  async createArticle(article: ArticleData) {
    return (await this.must('POST', '/articles', { article })).article;
  }

  async createComment(slug: string, body: string) {
    return (await this.must('POST', `/articles/${slug}/comments`, { comment: { body } })).comment;
  }
}

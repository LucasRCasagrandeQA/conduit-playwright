import { randomUUID } from 'node:crypto';

export type User = { username: string; email: string; password: string };
export type ArticleData = { title: string; description: string; body: string; tagList: string[] };

/** Autor e artigo que já vêm em toda base nova da demo. */
export const seed = { author: 'johndoe', slug: 'how-to-learn-javascript-efficiently', title: 'How to Learn JavaScript Efficiently' };

const uniqueId = () => randomUUID().slice(0, 8);

export function buildUser(): User {
  const id = uniqueId();
  // example.com é reservado: nenhum e-mail chega a uma pessoa real.
  return { username: `qa-${id}`, email: `qa-${id}@example.com`, password: randomUUID() };
}

export function buildArticle(overrides: Partial<ArticleData> = {}): ArticleData {
  const id = uniqueId();
  return { title: `Artigo ${id}`, description: `Resumo ${id}`, body: `Texto do artigo ${id}`, tagList: [`tag-${id}`], ...overrides };
}

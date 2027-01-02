import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from './db';
import { BOOK_CATEGORIES } from './site';

export interface BookAssignment { url: string; categories: string[] }

/** Preserve reviewed entries. Never silently accept a changed or empty classification. */
export function mergeBookAssignments(reviewed: BookAssignment[], stored: BookAssignment[]): BookAssignment[] {
  const known = new Set<string>(BOOK_CATEGORIES);
  const entries = new Map(reviewed.map((book) => [book.url, book]));
  if (entries.size !== reviewed.length) throw new Error('Duplicate reviewed book URL');
  const seen = new Set<string>();
  for (const book of stored) {
    if (seen.has(book.url)) throw new Error(`Duplicate stored book URL: ${book.url}`);
    seen.add(book.url);
    if (book.categories.length < 1 || book.categories.length > 2 ||
        new Set(book.categories).size !== book.categories.length || book.categories.some((c) => !known.has(c))) {
      throw new Error(`Review book categories before continuing: ${book.url}`);
    }
    const previous = entries.get(book.url);
    if (previous && JSON.stringify(previous.categories) !== JSON.stringify(book.categories)) {
      throw new Error(`Reviewed book categories differ from database: ${book.url}`);
    }
    if (!previous) entries.set(book.url, book);
  }
  for (const book of reviewed) {
    if (!seen.has(book.url)) throw new Error(`Reviewed book missing from database: ${book.url}`);
  }
  return [...entries.values()];
}

export function syncBookAssignments(db: Db, path = join(process.cwd(), 'data', 'categorization', 'books-assignments.json')): void {
  const reviewed = JSON.parse(readFileSync(path, 'utf8')) as BookAssignment[];
  const rows = db.prepare('SELECT url, categories_json FROM books ORDER BY url').all() as { url: string; categories_json: string }[];
  const merged = mergeBookAssignments(reviewed, rows.map((r) => ({ url: r.url, categories: JSON.parse(r.categories_json) })));
  if (JSON.stringify(merged) === JSON.stringify(reviewed)) return;
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  renameSync(temporary, path);
}

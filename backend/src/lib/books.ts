import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { BookDTO } from './types';
import type { CreateBookInput, UpdateBookInput } from './validation';

interface BookRow {
  id: string;
  title: string;
  author_name: string;
  genre: string;
  price: number;
  published: string;
  isbn: string;
  description: string | null;
  page_count: number | null;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
}

function mapBook(row: BookRow): BookDTO {
  return {
    id: row.id,
    title: row.title,
    authorName: row.author_name,
    genre: row.genre,
    price: row.price,
    published: row.published,
    isbn: row.isbn,
    ...(row.description ? { description: row.description } : {}),
    ...(row.page_count !== null ? { pageCount: row.page_count } : {}),
    ...(row.cover_image_url ? { coverImageUrl: row.cover_image_url } : {}),
  };
}

function selectAll(db: DatabaseSync): BookRow[] {
  return db
    .prepare('SELECT * FROM books ORDER BY created_at ASC, rowid ASC')
    .all() as unknown as BookRow[];
}

export function listBooks(db: DatabaseSync): BookDTO[] {
  return selectAll(db).map(mapBook);
}

export function getBookById(db: DatabaseSync, id: string): BookDTO | null {
  const row = db.prepare('SELECT * FROM books WHERE id = ?').get(id) as unknown as
    BookRow | undefined;
  return row ? mapBook(row) : null;
}

export function isbnExists(db: DatabaseSync, isbn: string, excludeId?: string): boolean {
  const row = excludeId
    ? db.prepare('SELECT id FROM books WHERE isbn = ? AND id <> ?').get(isbn, excludeId)
    : db.prepare('SELECT id FROM books WHERE isbn = ?').get(isbn);
  return Boolean(row);
}

export function createBook(db: DatabaseSync, input: CreateBookInput): BookDTO {
  const id = randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO books (
      id, title, author_name, genre, price, published, isbn,
      description, page_count, cover_image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title,
    input.authorName,
    input.genre,
    input.price,
    input.published,
    input.isbn,
    input.description ?? null,
    input.pageCount ?? null,
    input.coverImageUrl ?? null,
    now,
    now,
  );

  const created = getBookById(db, id);
  if (!created) {
    throw new Error('Failed to read the created book.');
  }
  return created;
}

export function updateBook(db: DatabaseSync, id: string, input: UpdateBookInput): BookDTO | null {
  const existing = getBookById(db, id);
  if (!existing) return null;

  const has = (key: keyof UpdateBookInput) => Object.prototype.hasOwnProperty.call(input, key);

  const next = {
    title: input.title ?? existing.title,
    authorName: input.authorName ?? existing.authorName,
    genre: input.genre ?? existing.genre,
    price: input.price ?? existing.price,
    published: input.published ?? existing.published,
    isbn: input.isbn ?? existing.isbn,
    description: has('description') ? (input.description ?? null) : (existing.description ?? null),
    pageCount: has('pageCount') ? (input.pageCount ?? null) : (existing.pageCount ?? null),
    coverImageUrl: has('coverImageUrl')
      ? (input.coverImageUrl ?? null)
      : (existing.coverImageUrl ?? null),
  };

  db.prepare(
    `UPDATE books
     SET title = ?, author_name = ?, genre = ?, price = ?, published = ?, isbn = ?,
         description = ?, page_count = ?, cover_image_url = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    next.title,
    next.authorName,
    next.genre,
    next.price,
    next.published,
    next.isbn,
    next.description,
    next.pageCount,
    next.coverImageUrl,
    new Date().toISOString(),
    id,
  );

  return getBookById(db, id);
}

export function deleteBook(db: DatabaseSync, id: string): boolean {
  const result = db.prepare('DELETE FROM books WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

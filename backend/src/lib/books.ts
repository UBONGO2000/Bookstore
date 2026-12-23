import { randomUUID } from 'node:crypto';
import type { Client } from '@libsql/client';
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

async function selectAll(db: Client): Promise<BookRow[]> {
  const result = await db.execute('SELECT * FROM books ORDER BY created_at ASC, rowid ASC');
  return result.rows as unknown as BookRow[];
}

export async function listBooks(db: Client): Promise<BookDTO[]> {
  return (await selectAll(db)).map(mapBook);
}

export async function getBookById(db: Client, id: string): Promise<BookDTO | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM books WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0] as unknown as BookRow | undefined;
  return row ? mapBook(row) : null;
}

export async function isbnExists(db: Client, isbn: string, excludeId?: string): Promise<boolean> {
  const result = excludeId
    ? await db.execute({
        sql: 'SELECT id FROM books WHERE isbn = ? AND id <> ?',
        args: [isbn, excludeId],
      })
    : await db.execute({
        sql: 'SELECT id FROM books WHERE isbn = ?',
        args: [isbn],
      });
  return result.rows.length > 0;
}

export async function createBook(db: Client, input: CreateBookInput): Promise<BookDTO> {
  const id = randomUUID();
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO books (
      id, title, author_name, genre, price, published, isbn,
      description, page_count, cover_image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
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
    ],
  });

  const created = await getBookById(db, id);
  if (!created) {
    throw new Error('Failed to read the created book.');
  }
  return created;
}

export async function updateBook(
  db: Client,
  id: string,
  input: UpdateBookInput,
): Promise<BookDTO | null> {
  const existing = await getBookById(db, id);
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

  await db.execute({
    sql: `UPDATE books
     SET title = ?, author_name = ?, genre = ?, price = ?, published = ?, isbn = ?,
         description = ?, page_count = ?, cover_image_url = ?, updated_at = ?
     WHERE id = ?`,
    args: [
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
    ],
  });

  return getBookById(db, id);
}

export async function deleteBook(db: Client, id: string): Promise<boolean> {
  const result = await db.execute({
    sql: 'DELETE FROM books WHERE id = ?',
    args: [id],
  });
  return result.rowsAffected > 0;
}

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEED_BOOKS } from './seed';

interface GlobalWithDb {
  __bookstoreDb?: DatabaseSync;
  __bookstoreDbPath?: string;
}

const globalForDb = globalThis as typeof globalThis & GlobalWithDb;

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author_name TEXT NOT NULL,
      genre TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      published TEXT NOT NULL,
      isbn TEXT NOT NULL UNIQUE,
      description TEXT,
      page_count INTEGER CHECK (page_count IS NULL OR page_count >= 1),
      cover_image_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      zip_code TEXT,
      country TEXT,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const seeded = db.prepare("SELECT value FROM meta WHERE key = 'books_seeded'").get() as
    { value: string } | undefined;

  if (seeded) return;

  const insert = db.prepare(`
    INSERT INTO books (
      id, title, author_name, genre, price, published, isbn,
      description, page_count, cover_image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const book of SEED_BOOKS) {
    insert.run(
      book.id,
      book.title,
      book.authorName,
      book.genre,
      book.price,
      book.published,
      book.isbn,
      now,
      now,
    );
  }

  db.prepare("INSERT INTO meta (key, value) VALUES ('books_seeded', '1')").run();
}

export function getDb(): DatabaseSync {
  const dbPath = process.env['DATABASE_PATH'] || join(process.cwd(), 'data', 'bookstore.db');

  if (globalForDb.__bookstoreDb && globalForDb.__bookstoreDbPath === dbPath) {
    return globalForDb.__bookstoreDb;
  }

  if (globalForDb.__bookstoreDb) {
    try {
      globalForDb.__bookstoreDb.close();
    } catch {
      // Ignore close errors when switching test databases.
    }
  }

  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // Some filesystems do not support WAL; SQLite falls back safely.
    }
  }

  initializeSchema(db);

  globalForDb.__bookstoreDb = db;
  globalForDb.__bookstoreDbPath = dbPath;
  return db;
}

export function closeDb(): void {
  if (!globalForDb.__bookstoreDb) return;
  try {
    globalForDb.__bookstoreDb.close();
  } catch {
    // Ignore close errors during shutdown.
  }
  globalForDb.__bookstoreDb = undefined;
  globalForDb.__bookstoreDbPath = undefined;
}

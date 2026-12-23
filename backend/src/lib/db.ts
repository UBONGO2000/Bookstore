import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { SEED_BOOKS } from './seed';

export type Database = Client;

interface GlobalWithDb {
  __bookstoreDb?: Client;
  __bookstoreDbKey?: string;
  __bookstoreDbReady?: Promise<Client>;
}

interface DatabaseConfig {
  url: string;
  authToken?: string;
  key: string;
  localPath?: string;
}

const globalForDb = globalThis as typeof globalThis & GlobalWithDb;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS books (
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
  )`,
  `CREATE TABLE IF NOT EXISTS users (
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
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
];

function resolveDatabaseConfig(): DatabaseConfig {
  const tursoUrl = process.env['TURSO_DATABASE_URL']?.trim();
  if (tursoUrl) {
    const authToken = process.env['TURSO_AUTH_TOKEN']?.trim();
    return {
      url: tursoUrl,
      ...(authToken ? { authToken } : {}),
      key: tursoUrl,
    };
  }

  const dbPath = process.env['DATABASE_PATH'] || join(process.cwd(), 'data', 'bookstore.db');
  if (dbPath === ':memory:') {
    return { url: 'file::memory:', key: ':memory:' };
  }

  const absolutePath = resolve(/*turbopackIgnore: true*/ dbPath);
  return {
    url: `file:${absolutePath}`,
    key: absolutePath,
    localPath: absolutePath,
  };
}

async function initializeSchema(db: Client): Promise<void> {
  try {
    await db.execute('PRAGMA foreign_keys = ON');
  } catch {
    // Some remote libSQL endpoints handle foreign keys server-side.
  }

  for (const statement of SCHEMA_STATEMENTS) {
    await db.execute(statement);
  }

  const seeded = await db.execute({
    sql: "SELECT value FROM meta WHERE key = 'books_seeded'",
    args: [],
  });
  if (seeded.rows.length > 0) return;

  const now = new Date().toISOString();
  const statements = SEED_BOOKS.map((book) => ({
    sql: `INSERT OR IGNORE INTO books (
      id, title, author_name, genre, price, published, isbn,
      description, page_count, cover_image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?)`,
    args: [
      book.id,
      book.title,
      book.authorName,
      book.genre,
      book.price,
      book.published,
      book.isbn,
      now,
      now,
    ],
  }));

  statements.push({
    sql: "INSERT OR IGNORE INTO meta (key, value) VALUES ('books_seeded', '1')",
    args: [],
  });

  await db.batch(statements, 'write');
}

export async function getDb(): Promise<Client> {
  const config = resolveDatabaseConfig();

  if (globalForDb.__bookstoreDb && globalForDb.__bookstoreDbKey === config.key) {
    return globalForDb.__bookstoreDbReady!;
  }

  if (globalForDb.__bookstoreDb) {
    try {
      globalForDb.__bookstoreDb.close();
    } catch {
      // Ignore close errors when switching test databases.
    }
  }

  if (config.localPath) {
    mkdirSync(dirname(config.localPath), { recursive: true });
  }

  const db = createClient({
    url: config.url,
    ...(config.authToken ? { authToken: config.authToken } : {}),
  });

  globalForDb.__bookstoreDb = db;
  globalForDb.__bookstoreDbKey = config.key;
  globalForDb.__bookstoreDbReady = initializeSchema(db)
    .then(() => db)
    .catch((error: unknown) => {
      if (globalForDb.__bookstoreDb === db) {
        globalForDb.__bookstoreDb = undefined;
        globalForDb.__bookstoreDbKey = undefined;
        globalForDb.__bookstoreDbReady = undefined;
      }
      throw error;
    });

  return globalForDb.__bookstoreDbReady;
}

export function closeDb(): void {
  if (globalForDb.__bookstoreDb) {
    try {
      globalForDb.__bookstoreDb.close();
    } catch {
      // Ignore close errors during shutdown.
    }
  }
  globalForDb.__bookstoreDb = undefined;
  globalForDb.__bookstoreDbKey = undefined;
  globalForDb.__bookstoreDbReady = undefined;
}

import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { promisify } from 'node:util';
import type { Client } from '@libsql/client';
import { getDb } from './db';
import type { PublicUser } from './types';
import type { SignupInput } from './validation';

export const SESSION_COOKIE = 'bookstore_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

interface UserRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  country: string | null;
  password_hash: string;
  created_at: string;
}

interface SessionUserRow extends UserRow {
  expires_at: string;
}

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    ...(row.phone ? { phone: row.phone } : {}),
    ...(row.address ? { address: row.address } : {}),
    ...(row.city ? { city: row.city } : {}),
    ...(row.state ? { state: row.state } : {}),
    ...(row.zip_code ? { zipCode: row.zip_code } : {}),
    ...(row.country ? { country: row.country } : {}),
    createdAt: row.created_at,
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;

  const derived = await scryptAsync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

export async function findUserByEmail(db: Client, email: string): Promise<UserRow | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE email = ?',
    args: [email],
  });
  return result.rows[0] as unknown as UserRow | undefined;
}

export async function findUserById(db: Client, id: string): Promise<UserRow | undefined> {
  const result = await db.execute({
    sql: 'SELECT * FROM users WHERE id = ?',
    args: [id],
  });
  return result.rows[0] as unknown as UserRow | undefined;
}

export async function registerUser(db: Client, input: SignupInput): Promise<PublicUser> {
  const passwordHash = await hashPassword(input.password);
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO users (
      id, email, first_name, last_name, phone, address, city, state, zip_code, country,
      password_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      input.email,
      input.firstName,
      input.lastName,
      input.phone ?? null,
      input.address ?? null,
      input.city ?? null,
      input.state ?? null,
      input.zipCode ?? null,
      input.country ?? null,
      passwordHash,
      createdAt,
    ],
  });

  const row = await findUserById(db, id);
  if (!row) throw new Error('Failed to read the created user.');
  return mapUser(row);
}

export async function authenticateUser(
  db: Client,
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const row = await findUserByEmail(db, email);
  if (!row) return null;

  const valid = await verifyPassword(password, row.password_hash);
  return valid ? mapUser(row) : null;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface SessionTokens {
  token: string;
  expiresAt: string;
}

export async function createSession(db: Client, userId: string): Promise<SessionTokens> {
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

  await db.batch(
    [
      {
        sql: 'DELETE FROM sessions WHERE expires_at <= ?',
        args: [now.toISOString()],
      },
      {
        sql: 'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
        args: [hashToken(token), userId, expiresAt, now.toISOString()],
      },
    ],
    'write',
  );

  return { token, expiresAt };
}

export async function getSessionUser(request: NextRequest): Promise<PublicUser | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const tokenHash = hashToken(token);
  const result = await db.execute({
    sql: `SELECT users.*, sessions.expires_at AS expires_at
       FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ?`,
    args: [tokenHash],
  });
  const row = result.rows[0] as unknown as SessionUserRow | undefined;

  if (!row) return null;

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.execute({
      sql: 'DELETE FROM sessions WHERE token_hash = ?',
      args: [tokenHash],
    });
    return null;
  }

  return mapUser(row);
}

export async function destroySession(request: NextRequest): Promise<void> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const db = await getDb();
  await db.execute({
    sql: 'DELETE FROM sessions WHERE token_hash = ?',
    args: [hashToken(token)],
  });
}

function cookieOptions() {
  const sameSite = process.env['COOKIE_SAME_SITE'] === 'none' ? 'none' : 'lax';
  const secure = process.env.NODE_ENV === 'production' || sameSite === 'none';
  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
  } as const;
}

export function attachSessionCookie(response: NextResponse, session: SessionTokens): NextResponse {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: session.token,
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: '',
    ...cookieOptions(),
    maxAge: 0,
  });
  return response;
}

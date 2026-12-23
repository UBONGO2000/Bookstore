import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let booksRoute: typeof import('@/app/api/books/route');
let bookByIdRoute: typeof import('@/app/api/books/[id]/route');
let signupRoute: typeof import('@/app/api/auth/signup/route');
let signinRoute: typeof import('@/app/api/auth/signin/route');
let signoutRoute: typeof import('@/app/api/auth/signout/route');
let meRoute: typeof import('@/app/api/auth/me/route');
let healthRoute: typeof import('@/app/api/health/route');
let closeDb: typeof import('@/lib/db').closeDb;

const tempDir = mkdtempSync(join(tmpdir(), 'bookstore-api-'));

interface RequestOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  origin?: string | null;
}

function makeRequest(path: string, options: RequestOptions = {}): NextRequest {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  if (options.cookie) headers.set('cookie', options.cookie);
  if (options.origin !== null) headers.set('origin', options.origin ?? 'http://localhost:4200');

  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method ?? 'GET',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
}

function routeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

function sessionCookie(response: Response): string {
  const setCookie = response.headers.get('set-cookie') ?? '';
  const match = /bookstore_session=([^;]+)/.exec(setCookie);
  if (!match?.[1]) throw new Error(`Missing session cookie in: ${setCookie}`);
  return `bookstore_session=${match[1]}`;
}

beforeAll(async () => {
  process.env['DATABASE_PATH'] = join(tempDir, 'test.db');
  delete process.env['CORS_ORIGINS'];
  delete process.env['COOKIE_SAME_SITE'];

  booksRoute = await import('@/app/api/books/route');
  bookByIdRoute = await import('@/app/api/books/[id]/route');
  signupRoute = await import('@/app/api/auth/signup/route');
  signinRoute = await import('@/app/api/auth/signin/route');
  signoutRoute = await import('@/app/api/auth/signout/route');
  meRoute = await import('@/app/api/auth/me/route');
  healthRoute = await import('@/app/api/health/route');
  closeDb = (await import('@/lib/db')).closeDb;
});

afterAll(() => {
  closeDb();
  rmSync(tempDir, { recursive: true, force: true });
});

describe('health and CORS', () => {
  it('reports the service as healthy', async () => {
    const response = await healthRoute.GET(makeRequest('/api/health'));
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ status: 'ok', service: 'bookstore-api' });
  });

  it('adds CORS headers for allowed origins and answers preflight requests', async () => {
    const response = await booksRoute.GET(makeRequest('/api/books'));
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:4200');
    expect(response.headers.get('access-control-allow-credentials')).toBe('true');

    const preflight = booksRoute.OPTIONS(makeRequest('/api/books', { method: 'OPTIONS' }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toContain('PATCH');
  });

  it('does not allow unknown origins', async () => {
    const response = await booksRoute.GET(
      makeRequest('/api/books', { origin: 'https://evil.example' }),
    );
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('books API', () => {
  const newBook = {
    title: 'Domain-Driven Design',
    authorName: 'Eric Evans',
    genre: 'Software Engineering',
    price: 45,
    published: '2003-08-30',
    isbn: '978-0-321-12521-7',
  };

  let managerCookie = '';

  beforeAll(async () => {
    const response = await signupRoute.POST(
      makeRequest('/api/auth/signup', {
        method: 'POST',
        body: {
          email: 'manager@example.com',
          password: 'Password1',
          firstName: 'Ada',
          lastName: 'Manager',
        },
      }),
    );
    expect(response.status).toBe(201);
    managerCookie = sessionCookie(response);
  });

  it('lists the seeded books without requiring authentication', async () => {
    const response = await booksRoute.GET(makeRequest('/api/books'));
    expect(response.status).toBe(200);
    const body = await readJson(response);
    const books = body['books'] as Array<{ id: string }>;
    expect(books.map((book) => book.id)).toEqual([
      'clean-code',
      'sapiens',
      'the-great-gatsby',
      'thinking-fast-and-slow',
    ]);
  });

  it('rejects unauthenticated book mutations', async () => {
    const create = await booksRoute.POST(
      makeRequest('/api/books', { method: 'POST', body: newBook }),
    );
    expect(create.status).toBe(401);
    expect(((await readJson(create))['error'] as { code: string }).code).toBe('UNAUTHENTICATED');

    const update = await bookByIdRoute.PATCH(
      makeRequest('/api/books/clean-code', { method: 'PATCH', body: { title: 'Nope' } }),
      routeContext('clean-code'),
    );
    expect(update.status).toBe(401);

    const remove = await bookByIdRoute.DELETE(
      makeRequest('/api/books/clean-code', { method: 'DELETE' }),
      routeContext('clean-code'),
    );
    expect(remove.status).toBe(401);
  });

  it('creates a book and normalizes its ISBN', async () => {
    const response = await booksRoute.POST(
      makeRequest('/api/books', {
        method: 'POST',
        body: newBook,
        cookie: managerCookie,
      }),
    );
    expect(response.status).toBe(201);
    const body = await readJson(response);
    const book = body['book'] as Record<string, unknown>;
    expect(book['id']).toBeTruthy();
    expect(book['isbn']).toBe('9780321125217');
    expect(book['title']).toBe('Domain-Driven Design');
  });

  it('rejects an invalid payload', async () => {
    const response = await booksRoute.POST(
      makeRequest('/api/books', {
        method: 'POST',
        body: { ...newBook, title: '', published: '2020-02-30', isbn: '123' },
        cookie: managerCookie,
      }),
    );
    expect(response.status).toBe(400);
    const body = await readJson(response);
    expect((body['error'] as { code: string }).code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate ISBN even when formatted differently', async () => {
    const response = await booksRoute.POST(
      makeRequest('/api/books', {
        method: 'POST',
        body: { ...newBook, title: 'Another copy', isbn: '9780321125217' },
        cookie: managerCookie,
      }),
    );
    expect(response.status).toBe(409);
    const body = await readJson(response);
    expect((body['error'] as { code: string }).code).toBe('ISBN_ALREADY_EXISTS');
  });

  it('reads, updates, clears optional fields and deletes a book', async () => {
    const listResponse = await booksRoute.GET(makeRequest('/api/books'));
    const listBody = await readJson(listResponse);
    const created = (listBody['books'] as Array<{ id: string; title: string }>).find(
      (book) => book.title === 'Domain-Driven Design',
    );
    expect(created).toBeTruthy();
    const id = created!.id;

    const getResponse = await bookByIdRoute.GET(makeRequest(`/api/books/${id}`), routeContext(id));
    expect(getResponse.status).toBe(200);

    const patchResponse = await bookByIdRoute.PATCH(
      makeRequest(`/api/books/${id}`, {
        method: 'PATCH',
        body: {
          title: 'Domain-Driven Design (2nd edition)',
          description: 'A classic.',
          pageCount: 560,
        },
        cookie: managerCookie,
      }),
      routeContext(id),
    );
    expect(patchResponse.status).toBe(200);
    const updated = (await readJson(patchResponse))['book'] as Record<string, unknown>;
    expect(updated['title']).toBe('Domain-Driven Design (2nd edition)');
    expect(updated['description']).toBe('A classic.');
    expect(updated['pageCount']).toBe(560);

    const clearResponse = await bookByIdRoute.PATCH(
      makeRequest(`/api/books/${id}`, {
        method: 'PATCH',
        body: { description: null, pageCount: null },
        cookie: managerCookie,
      }),
      routeContext(id),
    );
    const cleared = (await readJson(clearResponse))['book'] as Record<string, unknown>;
    expect(cleared['description']).toBeUndefined();
    expect(cleared['pageCount']).toBeUndefined();

    const deleteResponse = await bookByIdRoute.DELETE(
      makeRequest(`/api/books/${id}`, { method: 'DELETE', cookie: managerCookie }),
      routeContext(id),
    );
    expect(deleteResponse.status).toBe(204);

    const missingResponse = await bookByIdRoute.GET(
      makeRequest(`/api/books/${id}`),
      routeContext(id),
    );
    expect(missingResponse.status).toBe(404);
  });

  it('rejects an empty patch and unknown book', async () => {
    const emptyPatch = await bookByIdRoute.PATCH(
      makeRequest('/api/books/clean-code', {
        method: 'PATCH',
        body: {},
        cookie: managerCookie,
      }),
      routeContext('clean-code'),
    );
    expect(emptyPatch.status).toBe(400);

    const unknown = await bookByIdRoute.PATCH(
      makeRequest('/api/books/unknown', {
        method: 'PATCH',
        body: { title: 'Nope' },
        cookie: managerCookie,
      }),
      routeContext('unknown'),
    );
    expect(unknown.status).toBe(404);
  });
});

describe('auth API', () => {
  const account = {
    email: 'Reader@Example.com',
    password: 'Password1',
    firstName: 'Jane',
    lastName: 'Doe',
    city: 'Paris',
  };

  let cookie = '';

  it('signs up a user, sets an httpOnly cookie and returns the profile', async () => {
    const response = await signupRoute.POST(
      makeRequest('/api/auth/signup', { method: 'POST', body: account }),
    );
    expect(response.status).toBe(201);
    const body = await readJson(response);
    const user = body['user'] as Record<string, unknown>;
    expect(user['email']).toBe('reader@example.com');
    expect(user['city']).toBe('Paris');
    expect(user['password']).toBeUndefined();

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');
    expect(setCookie).not.toContain(account.password);
    cookie = sessionCookie(response);
  });

  it('rejects a duplicate email and invalid signup payloads', async () => {
    const duplicate = await signupRoute.POST(
      makeRequest('/api/auth/signup', { method: 'POST', body: account }),
    );
    expect(duplicate.status).toBe(409);

    const weak = await signupRoute.POST(
      makeRequest('/api/auth/signup', {
        method: 'POST',
        body: { ...account, email: 'other@example.com', password: 'weak' },
      }),
    );
    expect(weak.status).toBe(400);
  });

  it('returns the current user from the session cookie', async () => {
    const response = await meRoute.GET(makeRequest('/api/auth/me', { cookie }));
    expect(response.status).toBe(200);
    const user = (await readJson(response))['user'] as Record<string, unknown>;
    expect(user['email']).toBe('reader@example.com');
  });

  it('rejects an unauthenticated /me request', async () => {
    const response = await meRoute.GET(makeRequest('/api/auth/me'));
    expect(response.status).toBe(401);
  });

  it('rejects a wrong password and signs in with valid credentials', async () => {
    const bad = await signinRoute.POST(
      makeRequest('/api/auth/signin', {
        method: 'POST',
        body: { email: account.email, password: 'WrongPass1' },
      }),
    );
    expect(bad.status).toBe(401);

    const good = await signinRoute.POST(
      makeRequest('/api/auth/signin', {
        method: 'POST',
        body: { email: account.email, password: account.password },
      }),
    );
    expect(good.status).toBe(200);
    cookie = sessionCookie(good);
  });

  it('signs out and invalidates the session', async () => {
    const response = await signoutRoute.POST(
      makeRequest('/api/auth/signout', { method: 'POST', cookie }),
    );
    expect(response.status).toBe(200);
    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('bookstore_session=;');

    const me = await meRoute.GET(makeRequest('/api/auth/me', { cookie }));
    expect(me.status).toBe(401);
  });
});

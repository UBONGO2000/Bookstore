import type { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { createBook, isbnExists, listBooks } from '@/lib/books';
import {
  errorResponse,
  jsonResponse,
  optionsResponse,
  readJson,
  validationError,
} from '@/lib/http';
import { createBookSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const books = await listBooks(await getDb());
  return jsonResponse({ books }, 200, request);
}

export async function POST(request: NextRequest) {
  if (!(await getSessionUser(request))) {
    return errorResponse('UNAUTHENTICATED', 'Authentication required.', 401, request);
  }

  const parsed = createBookSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error, request);

  const db = await getDb();
  if (await isbnExists(db, parsed.data.isbn)) {
    return errorResponse(
      'ISBN_ALREADY_EXISTS',
      'A book with this ISBN already exists.',
      409,
      request,
    );
  }

  try {
    const book = await createBook(db, parsed.data);
    return jsonResponse({ book }, 201, request);
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      return errorResponse(
        'ISBN_ALREADY_EXISTS',
        'A book with this ISBN already exists.',
        409,
        request,
      );
    }
    return errorResponse('BOOK_CREATE_FAILED', 'Unable to create the book.', 500, request);
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

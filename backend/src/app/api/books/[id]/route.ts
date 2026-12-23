import { NextResponse, type NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { deleteBook, getBookById, isbnExists, updateBook } from '@/lib/books';
import { getDb } from '@/lib/db';
import {
  errorResponse,
  jsonResponse,
  optionsResponse,
  readJson,
  validationError,
  withCors,
} from '@/lib/http';
import { updateBookSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const book = await getBookById(await getDb(), id);
  if (!book) return errorResponse('BOOK_NOT_FOUND', 'Book not found.', 404, request);
  return jsonResponse({ book }, 200, request);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await getSessionUser(request))) {
    return errorResponse('UNAUTHENTICATED', 'Authentication required.', 401, request);
  }

  const { id } = await context.params;
  const parsed = updateBookSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error, request);

  const db = await getDb();
  if (!(await getBookById(db, id))) {
    return errorResponse('BOOK_NOT_FOUND', 'Book not found.', 404, request);
  }
  if (parsed.data.isbn && (await isbnExists(db, parsed.data.isbn, id))) {
    return errorResponse(
      'ISBN_ALREADY_EXISTS',
      'A book with this ISBN already exists.',
      409,
      request,
    );
  }

  try {
    const book = await updateBook(db, id, parsed.data);
    if (!book) return errorResponse('BOOK_NOT_FOUND', 'Book not found.', 404, request);
    return jsonResponse({ book }, 200, request);
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      return errorResponse(
        'ISBN_ALREADY_EXISTS',
        'A book with this ISBN already exists.',
        409,
        request,
      );
    }
    return errorResponse('BOOK_UPDATE_FAILED', 'Unable to update the book.', 500, request);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!(await getSessionUser(request))) {
    return errorResponse('UNAUTHENTICATED', 'Authentication required.', 401, request);
  }

  const { id } = await context.params;
  const deleted = await deleteBook(await getDb(), id);
  if (!deleted) return errorResponse('BOOK_NOT_FOUND', 'Book not found.', 404, request);
  return withCors(new NextResponse(null, { status: 204 }), request);
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

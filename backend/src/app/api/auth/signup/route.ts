import type { NextRequest } from 'next/server';
import { attachSessionCookie, createSession, findUserByEmail, registerUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import {
  errorResponse,
  jsonResponse,
  optionsResponse,
  readJson,
  validationError,
} from '@/lib/http';
import { signupSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  const parsed = signupSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error, request);

  const db = await getDb();
  if (await findUserByEmail(db, parsed.data.email)) {
    return errorResponse(
      'EMAIL_ALREADY_EXISTS',
      'An account with this email already exists.',
      409,
      request,
    );
  }

  try {
    const user = await registerUser(db, parsed.data);
    const session = await createSession(db, user.id);
    return attachSessionCookie(jsonResponse({ user }, 201, request), session);
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      return errorResponse(
        'EMAIL_ALREADY_EXISTS',
        'An account with this email already exists.',
        409,
        request,
      );
    }
    return errorResponse('SIGNUP_FAILED', 'Unable to create the account.', 500, request);
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

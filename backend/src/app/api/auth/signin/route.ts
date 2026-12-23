import type { NextRequest } from 'next/server';
import { attachSessionCookie, authenticateUser, createSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import {
  errorResponse,
  jsonResponse,
  optionsResponse,
  readJson,
  validationError,
} from '@/lib/http';
import { signinSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  const parsed = signinSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error, request);

  const db = await getDb();
  const user = await authenticateUser(db, parsed.data.email, parsed.data.password);
  if (!user) {
    return errorResponse('INVALID_CREDENTIALS', 'Invalid email or password.', 401, request);
  }

  const session = await createSession(db, user.id);
  return attachSessionCookie(jsonResponse({ user }, 200, request), session);
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

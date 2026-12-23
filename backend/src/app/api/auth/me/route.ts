import type { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return errorResponse('UNAUTHENTICATED', 'Authentication required.', 401, request);
  return jsonResponse({ user }, 200, request);
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

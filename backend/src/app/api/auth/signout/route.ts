import type { NextRequest } from 'next/server';
import { clearSessionCookie, destroySession } from '@/lib/auth';
import { jsonResponse, optionsResponse } from '@/lib/http';

export async function POST(request: NextRequest) {
  await destroySession(request);
  return clearSessionCookie(jsonResponse({ ok: true }, 200, request));
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

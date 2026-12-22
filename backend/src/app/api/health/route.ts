import type { NextRequest } from 'next/server';
import { jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return jsonResponse({ status: 'ok', service: 'bookstore-api' }, 200, request);
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

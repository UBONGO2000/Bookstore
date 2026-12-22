import { NextRequest, NextResponse } from 'next/server';
import type { ZodError } from 'zod';

function allowedOrigins(): string[] {
  return (process.env['CORS_ORIGINS'] ?? 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function withCors(response: NextResponse, request: NextRequest): NextResponse {
  const origin = request.headers.get('origin');
  const allowed = allowedOrigins();

  if (origin && (allowed.includes(origin) || allowed.includes('*'))) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Vary', 'Origin');
  }

  return response;
}

export function jsonResponse(body: unknown, status: number, request: NextRequest): NextResponse {
  return withCors(NextResponse.json(body, { status }), request);
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  request: NextRequest,
  details?: unknown,
): NextResponse {
  return jsonResponse(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    status,
    request,
  );
}

export function validationError(error: ZodError, request: NextRequest): NextResponse {
  return errorResponse('VALIDATION_ERROR', 'Invalid request body.', 400, request, {
    issues: error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  });
}

export function optionsResponse(request: NextRequest): NextResponse {
  const response = new NextResponse(null, { status: 204 });
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  response.headers.set('Access-Control-Max-Age', '86400');
  return withCors(response, request);
}

export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

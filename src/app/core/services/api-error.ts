import { HttpErrorResponse } from '@angular/common/http';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const payload = error.error as { error?: { message?: unknown } } | null;
    const message = payload?.error?.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }

    if (error.status === 0) {
      return 'Unable to reach the API server. Start the Next.js backend and try again.';
    }
  }

  return fallback;
}

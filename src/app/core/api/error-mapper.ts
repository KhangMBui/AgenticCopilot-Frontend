import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  message: string;
  statusCode?: number;
  raw?: unknown;
}

export function mapApiError(err: unknown): ApiError {
  if (err instanceof HttpErrorResponse) {
    const detail =
      err.error?.detail ||
      err.error?.message ||
      err.error?.error ||
      err.message ||
      'An unexpected error occurred.';
    return { message: detail, statusCode: err.status, raw: err };
  }
  if (err instanceof Error) {
    return { message: err.message };
  }
  return { message: 'An unexpected error occurred.', raw: err };
}

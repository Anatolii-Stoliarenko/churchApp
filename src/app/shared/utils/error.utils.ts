import { HttpErrorResponse } from '@angular/common/http';

/**
 * Readable message from an API error. reservation-api answers `{ error }` (sometimes `{ message }`).
 * Server and network errors return '' so the caller shows its own translated text.
 */
export function errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
        if (error.status === 0 || error.status >= 500) return '';
        const body = error.error as { error?: string; message?: string } | string | null;
        if (body && typeof body === 'object') return body.error || body.message || '';
        if (typeof body === 'string' && body.length < 200 && !body.trimStart().startsWith('<')) return body;
        return '';
    }
    if (error instanceof Error) return error.message;
    return typeof error === 'string' ? error : '';
}

/** Server-side or network failure worth retrying (e.g. a cold start on the hosting). */
export function isTransient(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
}

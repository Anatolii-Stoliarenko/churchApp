import { HttpErrorResponse } from '@angular/common/http';

/** Readable message from an API error (reservation-api answers `{ message }`). */
export function errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
        const body = error.error as { message?: string } | string | null;
        if (body && typeof body === 'object' && body.message) return body.message;
        if (typeof body === 'string' && body.length < 200) return body;
        return error.status ? `${error.status} ${error.statusText}` : error.message;
    }
    if (error instanceof Error) return error.message;
    return typeof error === 'string' ? error : '';
}

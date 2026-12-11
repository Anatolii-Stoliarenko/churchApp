import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService } from './auth.service';
import * as AuthActions from '../store/auth.actions';

/**
 * Sends the login token to the API and ends the session when the API rejects it
 * (expired token → 401, blocked account → 403 "Account is blocked").
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (!req.url.startsWith(environment.apiUrl)) return next(req);

    const auth = inject(AuthService);
    const store = inject(Store);
    const token = auth.getToken();
    const isLogin = /\/(login|register)$/.test(req.url);
    const request = token && !isLogin ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(request).pipe(
        catchError((error: unknown) => {
            if (token && !isLogin && error instanceof HttpErrorResponse) {
                const blocked = error.status === 403 && (error.error as { error?: string } | null)?.error === 'Account is blocked';
                if (error.status === 401 || blocked) {
                    store.dispatch(AuthActions.sessionExpired({ reason: blocked ? 'blocked' : 'expired' }));
                }
            }
            return throwError(() => error);
        }),
    );
};

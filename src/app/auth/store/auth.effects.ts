import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of, tap } from 'rxjs';

import { AuthService } from '../services/auth.service';
import * as AuthActions from './auth.actions';
import { ToastService } from '../../core/services/toast.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { errorMessage } from '../../core/utils/error.utils';

@Injectable()
export class AuthEffects {
    private readonly _actions$ = inject(Actions);
    private readonly _auth = inject(AuthService);
    private readonly _router = inject(Router);
    private readonly _toast = inject(ToastService);
    private readonly _i18n = inject(I18nService);

    login$ = createEffect(() =>
        this._actions$.pipe(
            ofType(AuthActions.login),
            mergeMap(action =>
                this._auth.login(action.payload).pipe(
                    map(response => AuthActions.loginSuccess({ user: response.user, token: response.token, message: response.message })),
                    catchError(error => of(AuthActions.loginFailure({ error: errorMessage(error) }))),
                ),
            ),
        ),
    );

    /** `message` is empty when the session is restored after a reload – then no redirect and no toast. */
    loginSuccess$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(AuthActions.loginSuccess),
                tap(action => {
                    this._auth.saveSession(action.user, action.token);
                    if (action.message) {
                        const returnUrl = this._router.routerState.snapshot.root.queryParamMap.get('returnUrl');
                        this._router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : '/schedule');
                        this._toast.success(this._i18n.t('toast.loggedIn', { name: action.user.name }));
                    }
                }),
            ),
        { dispatch: false },
    );

    loginFailure$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(AuthActions.loginFailure),
                tap(() => this._toast.error(this._i18n.t('toast.loginFailed'))),
            ),
        { dispatch: false },
    );

    logout$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(AuthActions.logout),
                tap(() => {
                    this._auth.clearSession();
                    this._router.navigate(['/login']);
                    this._toast.info(this._i18n.t('toast.loggedOut'));
                }),
            ),
        { dispatch: false },
    );

    register$ = createEffect(() =>
        this._actions$.pipe(
            ofType(AuthActions.register),
            mergeMap(action =>
                this._auth.register(action.payload).pipe(
                    map(response => AuthActions.registerSuccess({ message: response.message })),
                    catchError(error => of(AuthActions.registerFailure({ error: errorMessage(error) }))),
                ),
            ),
        ),
    );

    registerSuccess$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(AuthActions.registerSuccess),
                tap(() => {
                    this._router.navigate(['/login']);
                    this._toast.success(this._i18n.t('toast.registered'));
                }),
            ),
        { dispatch: false },
    );

    registerFailure$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(AuthActions.registerFailure),
                tap(action =>
                    this._toast.error(action.error ? `${this._i18n.t('toast.registerFailed')}: ${action.error}` : this._i18n.t('toast.registerFailed')),
                ),
            ),
        { dispatch: false },
    );
}

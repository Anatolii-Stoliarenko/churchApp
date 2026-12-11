import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, debounceTime, filter, map, mergeMap, of, retry, switchMap, tap, throwError, timer } from 'rxjs';

import * as ReservActions from './reservations.actions';
import * as AuthActions from '../../auth/store/auth.actions';
import { ReservationService } from '../services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { errorMessage, isTransient } from '../../core/utils/error.utils';

/** Error marker for failures that already ended the session (no second toast). */
const SESSION_ENDED = 'session-ended';

@Injectable()
export class ReservationEffects {
    private readonly _actions$ = inject(Actions);
    private readonly _reservations = inject(ReservationService);
    private readonly _toast = inject(ToastService);
    private readonly _i18n = inject(I18nService);

    getReservations$ = createEffect(() =>
        this._actions$.pipe(
            ofType(ReservActions.getReservations),
            switchMap(() =>
                this._reservations.getReservations().pipe(
                    // The hosted API sometimes fails on a cold start; GET is safe to repeat.
                    retry({ count: 2, delay: (error, attempt) => (isTransient(error) ? timer(attempt * 800) : throwError(() => error)) }),
                    map(response => ReservActions.getReservationsSuccess({ reservations: response.reservations ?? [], message: response.message })),
                    catchError(error => of(ReservActions.getReservationsFailure({ error: this._error(error) }))),
                ),
            ),
        ),
    );

    addReservation$ = createEffect(() =>
        this._actions$.pipe(
            ofType(ReservActions.addReservations),
            mergeMap(action =>
                this._reservations.addReservation(action.reservation).pipe(
                    map(response => ReservActions.addReservationsSuccess({ message: response.message })),
                    catchError(error => of(ReservActions.addReservationsFailure({ error: this._error(error) }))),
                ),
            ),
        ),
    );

    updateReservation$ = createEffect(() =>
        this._actions$.pipe(
            ofType(ReservActions.updateReservations),
            mergeMap(action =>
                this._reservations.updateReservation(action.id, action.payload).pipe(
                    map(response => ReservActions.updateReservationsSuccess({ message: response.message })),
                    catchError(error => of(ReservActions.updateReservationsFailure({ error: this._error(error) }))),
                ),
            ),
        ),
    );

    deleteReservation$ = createEffect(() =>
        this._actions$.pipe(
            ofType(ReservActions.deleteReservations),
            mergeMap(action =>
                this._reservations.deleteReservation(action.id).pipe(
                    map(response => ReservActions.deleteReservationsSuccess({ message: response.message })),
                    catchError(error => of(ReservActions.deleteReservationsFailure({ error: this._error(error) }))),
                ),
            ),
        ),
    );

    /** E-mails are visible only to logged-in users, so reload when the session changes. */
    reloadOnSession$ = createEffect(() =>
        this._actions$.pipe(
            ofType(AuthActions.loginSuccess, AuthActions.logout, AuthActions.sessionExpired),
            filter(action => action.type !== AuthActions.loginSuccess.type || !!(action as { message?: string }).message),
            map(() => ReservActions.getReservations()),
        ),
    );

    /** After any change reload the list once (a weekly booking fires several requests). */
    reloadAfterChange$ = createEffect(() =>
        this._actions$.pipe(
            ofType(ReservActions.addReservationsSuccess, ReservActions.updateReservationsSuccess, ReservActions.deleteReservationsSuccess),
            debounceTime(150),
            map(() => ReservActions.getReservations()),
        ),
    );

    successToasts$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(ReservActions.addReservationsSuccess, ReservActions.updateReservationsSuccess, ReservActions.deleteReservationsSuccess),
                debounceTime(150),
                tap(action => {
                    const key =
                        action.type === ReservActions.addReservationsSuccess.type
                            ? 'toast.added'
                            : action.type === ReservActions.updateReservationsSuccess.type
                              ? 'toast.updated'
                              : 'toast.deleted';
                    this._toast.success(this._i18n.t(key));
                }),
            ),
        { dispatch: false },
    );

    failureToasts$ = createEffect(
        () =>
            this._actions$.pipe(
                ofType(
                    ReservActions.getReservationsFailure,
                    ReservActions.addReservationsFailure,
                    ReservActions.updateReservationsFailure,
                    ReservActions.deleteReservationsFailure,
                ),
                // The session handler already tells the user to log in again.
                filter(action => action.error !== SESSION_ENDED),
                tap(action => this._toast.error(action.error || this._i18n.t('toast.error'))),
            ),
        { dispatch: false },
    );

    /** Translated text for the errors the user can act on; otherwise the API message. */
    private _error(error: unknown): string {
        if (error instanceof HttpErrorResponse) {
            if (error.status === 401) return SESSION_ENDED;
            if (error.status === 409) return this._i18n.t('toast.conflict');
            if (error.status === 403) return error.error?.error === 'Account is blocked' ? SESSION_ENDED : this._i18n.t('toast.forbidden');
        }
        return errorMessage(error);
    }
}

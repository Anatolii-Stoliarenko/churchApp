import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, debounceTime, map, mergeMap, of, retry, switchMap, tap, throwError, timer } from 'rxjs';

import * as ReservActions from './reservations.actions';
import { ReservationService } from '../services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { errorMessage, isTransient } from '../../core/utils/error.utils';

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
                    catchError(error => of(ReservActions.getReservationsFailure({ error: errorMessage(error) }))),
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
                    catchError(error => of(ReservActions.addReservationsFailure({ error: errorMessage(error) }))),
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
                    catchError(error => of(ReservActions.updateReservationsFailure({ error: errorMessage(error) }))),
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
                    catchError(error => of(ReservActions.deleteReservationsFailure({ error: errorMessage(error) }))),
                ),
            ),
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
                tap(action => this._toast.error(action.error || this._i18n.t('toast.error'))),
            ),
        { dispatch: false },
    );
}

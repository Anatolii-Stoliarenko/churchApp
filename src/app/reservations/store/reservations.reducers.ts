import { createReducer, on } from '@ngrx/store';

import { ReservationState, initialReserveState } from './reservation.state';
import * as ReservationActions from './reservations.actions';
import * as AuthActions from '../../auth/store/auth.actions';

export const reservationReducer = createReducer<ReservationState>(
    initialReserveState,

    on(AuthActions.logout, state => ({ ...state, selectedDay: null, error: null, message: null })),

    on(ReservationActions.selectedDay, (state, { selectedDay }) => ({ ...state, selectedDay })),

    on(ReservationActions.getReservations, state => ({ ...state, loading: true, error: null })),
    on(ReservationActions.getReservationsSuccess, (state, { message, reservations }) => ({ ...state, loading: false, reservations, message })),
    on(ReservationActions.getReservationsFailure, (state, { error }) => ({ ...state, loading: false, error })),

    on(ReservationActions.addReservations, ReservationActions.updateReservations, ReservationActions.deleteReservations, state => ({
        ...state,
        updateReservationLoading: true,
    })),
    on(
        ReservationActions.addReservationsSuccess,
        ReservationActions.updateReservationsSuccess,
        ReservationActions.deleteReservationsSuccess,
        (state, { message }) => ({ ...state, updateReservationLoading: false, message }),
    ),
    on(
        ReservationActions.addReservationsFailure,
        ReservationActions.updateReservationsFailure,
        ReservationActions.deleteReservationsFailure,
        (state, { error }) => ({ ...state, updateReservationLoading: false, error }),
    ),
);

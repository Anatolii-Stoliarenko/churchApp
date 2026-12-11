import { createReducer, on } from '@ngrx/store';

import { Coverage, DateRange, emptyCoverage, ReservationState, initialReserveState } from './reservation.state';
import * as ReservationActions from './reservations.actions';
import * as AuthActions from '@features/auth/store/auth.actions';
import { monthOf, monthsBetween } from '@shared/utils/date.utils';
import { FetchedReservationModel } from '../models/reservations.model';

/** Marks a range as loaded (already when it is requested, so it is not requested twice). */
function cover(coverage: Coverage, { from, to }: DateRange): Coverage {
    if (!from && !to) return { months: [], openFrom: null, all: true };
    if (from && !to) {
        const month = monthOf(from);
        return { ...coverage, openFrom: coverage.openFrom && coverage.openFrom < month ? coverage.openFrom : month };
    }
    // Ranges are whole months; a range open at the start is not requested by the app.
    const months = monthsBetween(monthOf(from ?? to!), monthOf(to!));
    return { ...coverage, months: [...new Set([...coverage.months, ...months])].sort() };
}

/** The response replaces everything inside its range, so deleted reservations disappear too. */
function merge(current: FetchedReservationModel[] | null, { from, to }: DateRange, fresh: FetchedReservationModel[]): FetchedReservationModel[] {
    const outside = (current ?? []).filter(r => (from && r.date < from) || (to && r.date > to));
    return [...outside, ...fresh];
}

export const reservationReducer = createReducer<ReservationState>(
    initialReserveState,

    on(AuthActions.logout, state => ({ ...state, selectedDay: null, error: null, message: null })),

    on(ReservationActions.selectedDay, (state, { selectedDay }) => ({ ...state, selectedDay })),

    on(ReservationActions.getReservations, (state, { range }) => ({
        ...state,
        coverage: cover(state.coverage, range),
        pending: state.pending + 1,
        loading: true,
        error: null,
    })),
    on(ReservationActions.getReservationsSuccess, (state, { message, range, reservations }) => ({
        ...state,
        reservations: merge(state.reservations, range, reservations),
        pending: Math.max(0, state.pending - 1),
        loading: state.pending > 1,
        message,
    })),
    // Forget what was marked as loaded, so the next view asks again.
    on(ReservationActions.getReservationsFailure, (state, { error }) => ({
        ...state,
        coverage: emptyCoverage,
        pending: Math.max(0, state.pending - 1),
        loading: state.pending > 1,
        error,
    })),

    on(ReservationActions.addReservations, ReservationActions.updateReservations, ReservationActions.deleteReservations, state => ({
        ...state,
        updateReservationLoading: true,
    })),
    on(
        ReservationActions.addReservationsSuccess,
        ReservationActions.updateReservationsSuccess,
        ReservationActions.deleteReservationsSuccess,
        (state, { message }) => ({ ...state, updateReservationLoading: false, message, revision: state.revision + 1 }),
    ),
    on(
        ReservationActions.addReservationsFailure,
        ReservationActions.updateReservationsFailure,
        ReservationActions.deleteReservationsFailure,
        (state, { error }) => ({ ...state, updateReservationLoading: false, error }),
    ),
);

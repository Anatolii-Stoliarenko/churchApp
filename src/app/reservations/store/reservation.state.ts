import { FetchedReservationModel } from '../models/reservations.model';

/** Date range of one GET /reservations call; a missing end is open. */
export interface DateRange {
    from?: string;
    to?: string;
}

/** Which part of the calendar is already in the store, so it is not fetched twice. */
export interface Coverage {
    /** 'yyyy-MM' months loaded completely. */
    months: string[];
    /** Everything from this 'yyyy-MM' month onward is loaded. */
    openFrom: string | null;
    /** Every reservation is loaded. */
    all: boolean;
}

export interface ReservationState {
    selectedDay: string | null;
    reservations: FetchedReservationModel[] | null;
    coverage: Coverage;
    /** Grows after every saved change, so views with their own data (the list) can refresh. */
    revision: number;
    /** Number of GET requests in flight. */
    pending: number;
    loading: boolean;
    updateReservationLoading: boolean;
    error: string | null;
    message: string | null;
}

export const emptyCoverage: Coverage = { months: [], openFrom: null, all: false };

export const initialReserveState: ReservationState = {
    selectedDay: null,
    reservations: null,
    coverage: emptyCoverage,
    revision: 0,
    pending: 0,
    loading: false,
    updateReservationLoading: false,
    error: null,
    message: null,
};

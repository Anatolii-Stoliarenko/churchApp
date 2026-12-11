import { HttpErrorResponse } from '@angular/common/http';
import { computed, effect, inject, untracked } from '@angular/core';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { debounceTime, Observable, pipe, retry, tap, throwError, timer } from 'rxjs';

import { ToastService } from '@core/services/toast.service';
import { I18nService } from '@core/i18n/i18n.service';
import { errorMessage, isTransient } from '@shared/utils/error.utils';
import { monthEnd, monthOf, monthsBetween, monthStart } from '@shared/utils/date.utils';
import { AuthStore } from '@features/auth/store/auth.store';
import { DateRange, ReservationsApiService } from '../services/reservations-api.service';
import { ApiResponse, CreateReservationModel, FetchedReservationModel, updateReservationInterface } from '../models/reservations.model';

/** Which part of the calendar is already in the store, so it is not fetched twice. */
interface Coverage {
    /** 'yyyy-MM' months loaded completely. */
    months: string[];
    /** Everything from this 'yyyy-MM' month onward is loaded. */
    openFrom: string | null;
    /** Every reservation is loaded. */
    all: boolean;
}

interface ReservationsState {
    reservations: FetchedReservationModel[];
    coverage: Coverage;
    /** Grows after every saved change, so views with their own data (the list) can refresh. */
    revision: number;
    /** GET requests in flight. */
    pending: number;
    /** Create, change or delete requests in flight. */
    saving: number;
}

type Change = 'added' | 'updated' | 'deleted';

const emptyCoverage: Coverage = { months: [], openFrom: null, all: false };

const initialState: ReservationsState = { reservations: [], coverage: emptyCoverage, revision: 0, pending: 0, saving: 0 };

/** Error marker for failures that already ended the session (no second toast). */
const SESSION_ENDED = 'session-ended';

function isCovered(coverage: Coverage, month: string): boolean {
    return coverage.all || (!!coverage.openFrom && coverage.openFrom <= month) || coverage.months.includes(month);
}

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
function merge(current: FetchedReservationModel[], { from, to }: DateRange, fresh: FetchedReservationModel[]): FetchedReservationModel[] {
    return [...current.filter(r => (from && r.date < from) || (to && r.date > to)), ...fresh];
}

/** The smallest single range that refreshes everything loaded; null when nothing is loaded yet. */
function reloadRange(coverage: Coverage): DateRange | null {
    if (coverage.all) return {};
    const starts = [...coverage.months, ...(coverage.openFrom ? [coverage.openFrom] : [])].sort();
    if (!starts.length) return null;
    const from = monthStart(starts[0]);
    if (coverage.openFrom) return { from };
    return { from, to: monthEnd(coverage.months[coverage.months.length - 1]) };
}

/**
 * Reservations of the months the views asked for. The schedule and the booking wizard read from here;
 * the list pages through the API on its own and refreshes when `revision` grows.
 */
export const ReservationsStore = signalStore(
    { providedIn: 'root' },
    withState(initialState),
    withComputed(({ pending, saving }) => ({
        loading: computed(() => pending() > 0),
        isSaving: computed(() => saving() > 0),
    })),
    withMethods((store, api = inject(ReservationsApiService), toast = inject(ToastService), i18n = inject(I18nService)) => {
        /** Translated text for the errors the user can act on; otherwise the API message. */
        const describe = (error: unknown): string => {
            if (error instanceof HttpErrorResponse) {
                if (error.status === 401) return SESSION_ENDED;
                if (error.status === 409) return i18n.t('toast.conflict');
                if (error.status === 403) return error.error?.error === 'Account is blocked' ? SESSION_ENDED : i18n.t('toast.forbidden');
            }
            return errorMessage(error);
        };
        const fail = (error: unknown) => {
            const text = describe(error);
            // The session handler already tells the user to log in again.
            if (text !== SESSION_ENDED) toast.error(text || i18n.t('toast.error'));
        };

        const load = (range: DateRange) => {
            patchState(store, state => ({ coverage: cover(state.coverage, range), pending: state.pending + 1 }));
            api.getReservations(range)
                .pipe(
                    // The hosted API sometimes fails on a cold start; GET is safe to repeat.
                    retry({ count: 2, delay: (error, attempt) => (isTransient(error) ? timer(attempt * 800) : throwError(() => error)) }),
                )
                .subscribe({
                    next: ({ reservations }) =>
                        patchState(store, state => ({ reservations: merge(state.reservations, range, reservations ?? []), pending: state.pending - 1 })),
                    error: (error: unknown) => {
                        // Forget what was marked as loaded, so the next view asks again.
                        patchState(store, state => ({ coverage: emptyCoverage, pending: state.pending - 1 }));
                        fail(error);
                    },
                });
        };

        /** Fetches again only what is already loaded: one request over the loaded span. */
        const reload = () => {
            const range = reloadRange(store.coverage());
            if (range) load(range);
        };

        /** A weekly booking sends several requests: one toast and one reload after the last of them. */
        const changed = rxMethod<Change>(
            pipe(
                debounceTime(150),
                tap(change => {
                    toast.success(i18n.t(`toast.${change}`));
                    reload();
                }),
            ),
        );

        const save = (request: Observable<ApiResponse>, change: Change) => {
            patchState(store, state => ({ saving: state.saving + 1 }));
            request.subscribe({
                next: () => {
                    patchState(store, state => ({ saving: state.saving - 1, revision: state.revision + 1 }));
                    changed(change);
                },
                error: (error: unknown) => {
                    patchState(store, state => ({ saving: state.saving - 1 }));
                    fail(error);
                },
            });
        };

        return {
            /** Loads the months of these days that are not in the store yet (one request). */
            ensureDays(days: string[]): void {
                const coverage = store.coverage();
                const missing = [...new Set(days.map(monthOf))].filter(month => !isCovered(coverage, month)).sort();
                if (missing.length) load({ from: monthStart(missing[0]), to: monthEnd(missing[missing.length - 1]) });
            },

            /** Loads every reservation (past ones, statistics). */
            ensureAll(): void {
                if (!store.coverage().all) load({});
            },

            reload,

            add(reservation: CreateReservationModel): void {
                save(api.add(reservation), 'added');
            },

            update(id: string, payload: updateReservationInterface): void {
                save(api.update(id, payload), 'updated');
            },

            remove(id: string): void {
                save(api.remove(id), 'deleted');
            },
        };
    }),
    withHooks({
        onInit(store) {
            // E-mails are visible only to logged-in users, so reload what is loaded when the session changes.
            const user = inject(AuthStore).user;
            let previous = untracked(user)?.id;
            effect(() => {
                const id = user()?.id;
                if (id === previous) return;
                previous = id;
                untracked(() => store.reload());
            });
        },
    }),
);

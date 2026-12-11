import { computed, inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { addDays, monthEnd, monthOf, monthStart, rangesOverlap, toMinutes } from '../../core/utils/date.utils';
import { CurrentUserInterface, UserRole } from '../../auth/models/auth.model';
import { currentUserSelector } from '../../auth/store/auth.selectors';
import { coverageSelector, reservationsSelector } from '../store/reservations.selectors';
import { Coverage, DateRange } from '../store/reservation.state';
import * as ReservationActions from '../store/reservations.actions';
import {
    ApiResponse,
    BookingConflict,
    BookingRequest,
    CreateReservationModel,
    PlaceType,
    ReservationModel,
    ReservationStatus,
    ReservationListQuery,
    ResponseReservationModel,
    updateReservationInterface,
} from '../models/reservations.model';

/** Bookable hours shown in the schedule and the wizard. */
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 24;
export const MAX_REPEAT_WEEKS = 12;

@Injectable({ providedIn: 'root' })
export class ReservationService {
    private readonly _api = inject(ApiService);
    private readonly _store = inject(Store);

    readonly reservations = computed<ReservationModel[]>(() => this._reservations() ?? []);
    readonly currentUser = this._store.selectSignal(currentUserSelector);
    private readonly _reservations = this._store.selectSignal(reservationsSelector);
    private readonly _coverage = this._store.selectSignal(coverageSelector);

    // ====================== Loading by month ======================
    /** Loads the months of these days that are not in the store yet (one request). */
    ensureDays(days: string[]): void {
        const coverage = this._coverage();
        const missing = [...new Set(days.map(monthOf))].filter(month => !isCovered(coverage, month)).sort();
        if (!missing.length) return;
        this._load({ from: monthStart(missing[0]), to: monthEnd(missing[missing.length - 1]) });
    }

    /** Loads every reservation (past ones, statistics). */
    ensureAll(): void {
        if (!this._coverage().all) this._load({});
    }

    private _load(range: DateRange): void {
        this._store.dispatch(ReservationActions.getReservations({ range }));
    }

    // ====================== API (contract of reservation-api) ======================
    getReservations(range: DateRange = {}): Observable<ResponseReservationModel> {
        const query = new URLSearchParams(Object.entries(range).filter(([, value]) => !!value)).toString();
        return this._api.get(query ? `reservations?${query}` : 'reservations');
    }

    /** One page of the list; filters, search and sorting are done by the API. */
    getPage(query: ReservationListQuery, offset: number, limit: number): Observable<ResponseReservationModel> {
        const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
        for (const [key, value] of Object.entries(query)) {
            if (Array.isArray(value)) {
                if (value.length) params.set(key, value.join(','));
            } else if (value === true) {
                params.set(key, '1');
            } else if (value) {
                params.set(key, String(value));
            }
        }
        return this._api.get(`reservations?${params}`);
    }

    addReservation(reservation: CreateReservationModel): Observable<ApiResponse> {
        return this._api.post('reservations', reservation);
    }

    updateReservation(id: string, payload: updateReservationInterface): Observable<ApiResponse> {
        return this._api.patch(`reservations/${id}`, payload);
    }

    deleteReservation(id: string): Observable<ApiResponse> {
        return this._api.delete(`reservations/${id}`);
    }

    // ====================== Queries ======================
    byDay(day: string): ReservationModel[] {
        return this.reservations()
            .filter(r => r.date === day)
            .sort((a, b) => toMinutes(a.startHour) - toMinutes(b.startHour));
    }

    /** Reservations that overlap the given slot in a room (optionally ignoring one reservation, for edits). */
    overlapping(day: string, place: PlaceType, startHour: string, endHour: string, ignoreId?: string): ReservationModel[] {
        return this.reservations().filter(
            r => r.id !== ignoreId && r.date === day && r.place === place && rangesOverlap(r.startHour, r.endHour, startHour, endHour),
        );
    }

    /** Every room × week combination of a booking that collides with an existing reservation. */
    findConflicts(request: BookingRequest): BookingConflict[] {
        const conflicts: BookingConflict[] = [];
        for (const date of this.bookingDates(request)) {
            for (const place of request.places) {
                if (this.overlapping(date, place, request.startHour, request.endHour).length) {
                    conflicts.push({ date, place, startHour: request.startHour, endHour: request.endHour });
                }
            }
        }
        return conflicts;
    }

    bookingDates(request: Pick<BookingRequest, 'date' | 'weeks'>): string[] {
        const weeks = Math.min(Math.max(request.weeks || 1, 1), MAX_REPEAT_WEEKS);
        return Array.from({ length: weeks }, (_, i) => addDays(request.date, i * 7));
    }

    /**
     * Sends one POST per room and week (the API has no batch endpoint yet – see docs/PROGRESS.md, B4).
     * Returns the conflicts instead of sending when any exist.
     */
    book(request: BookingRequest): BookingConflict[] {
        const user = this.currentUser();
        if (!user) return [];
        const conflicts = this.findConflicts(request);
        if (conflicts.length) return conflicts;

        const status = this.initialStatus(user);
        for (const date of this.bookingDates(request)) {
            for (const place of request.places) {
                const reservation: CreateReservationModel = {
                    date,
                    startHour: request.startHour,
                    endHour: request.endHour,
                    place,
                    type: request.type,
                    comments: request.comments,
                    status,
                    user,
                };
                this._store.dispatch(ReservationActions.addReservations({ reservation }));
            }
        }
        return [];
    }

    update(id: string, payload: updateReservationInterface): void {
        this._store.dispatch(ReservationActions.updateReservations({ id, payload }));
    }

    remove(id: string): void {
        this._store.dispatch(ReservationActions.deleteReservations({ id }));
    }

    // ====================== Permissions (mirrors the previous UI rules) ======================
    initialStatus(user: CurrentUserInterface | null): ReservationStatus {
        return user?.role === UserRole.ADMIN ? ReservationStatus.APPROVED : ReservationStatus.PENDING;
    }

    canManage(reservation: ReservationModel | null, user: CurrentUserInterface | null): boolean {
        if (!reservation || !user) return false;
        return user.id === reservation.user?.id || this.canModerate(user);
    }

    canModerate(user: CurrentUserInterface | null): boolean {
        return user?.role === UserRole.ADMIN || user?.role === UserRole.MODERATOR;
    }

    canRepeat(user: CurrentUserInterface | null): boolean {
        return user?.role === UserRole.ADMIN;
    }
}

function isCovered(coverage: Coverage, month: string): boolean {
    return coverage.all || (!!coverage.openFrom && coverage.openFrom <= month) || coverage.months.includes(month);
}

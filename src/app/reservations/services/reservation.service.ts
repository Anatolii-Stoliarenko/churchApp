import { computed, inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { addDays, rangesOverlap, toMinutes } from '../../core/utils/date.utils';
import { CurrentUserInterface, UserRole } from '../../auth/models/auth.model';
import { currentUserSelector } from '../../auth/store/auth.selectors';
import { reservationsSelector } from '../store/reservations.selectors';
import * as ReservationActions from '../store/reservations.actions';
import {
    ApiResponse,
    BookingConflict,
    BookingRequest,
    CreateReservationModel,
    PlaceType,
    ReservationModel,
    ReservationStatus,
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

    // ====================== API (contract of reservation-api) ======================
    getReservations(): Observable<ResponseReservationModel> {
        return this._api.get('reservations');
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

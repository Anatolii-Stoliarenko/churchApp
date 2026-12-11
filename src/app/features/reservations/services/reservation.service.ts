import { computed, inject, Injectable } from '@angular/core';

import { addDays, rangesOverlap, toMinutes } from '@shared/utils/date.utils';
import { CurrentUserInterface, UserRole } from '@features/auth/models/auth.model';
import { AuthStore } from '@features/auth/store/auth.store';
import { ReservationsStore } from '../store/reservations.store';
import { BookingConflict, BookingRequest, CreateReservationModel, PlaceType, ReservationModel, ReservationStatus } from '../models/reservations.model';

/** Bookable hours shown in the schedule and the wizard. */
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 24;
export const MAX_REPEAT_WEEKS = 12;

/** Booking rules and queries over the reservations in ReservationsStore. */
@Injectable({ providedIn: 'root' })
export class ReservationService {
    private readonly _store = inject(ReservationsStore);
    private readonly _auth = inject(AuthStore);

    readonly reservations = computed<ReservationModel[]>(() => this._store.reservations());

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
        const user = this._auth.user();
        if (!user) return [];
        const conflicts = this.findConflicts(request);
        if (conflicts.length) return conflicts;

        for (const date of this.bookingDates(request)) {
            for (const place of request.places) {
                const reservation: CreateReservationModel = {
                    date,
                    startHour: request.startHour,
                    endHour: request.endHour,
                    place,
                    type: request.type,
                    comments: request.comments,
                };
                this._store.add(reservation);
            }
        }
        return [];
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

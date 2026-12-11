import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '../../../core/i18n/translate.pipe';
import { isPastDay, todayString } from '../../../core/utils/date.utils';
import { currentUserSelector } from '../../../auth/store/auth.selectors';
import { loadingReservationsSelector } from '../../store/reservations.selectors';
import { ReservationService } from '../../services/reservation.service';
import { ReservationModel, ReservationStatus, TYPES } from '../../models/reservations.model';
import { WeekStripComponent } from '../../components/week-strip.component';
import { DayGridComponent, SlotPick } from '../../components/day-grid.component';
import { ReservationDetailsComponent } from '../../components/reservation-details.component';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Day schedule. State lives in the URL (?day=&id=) so it survives reloads and can be shared. */
@Component({
    selector: 'app-schedule-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslatePipe, TranslateValuePipe, WeekStripComponent, DayGridComponent, ReservationDetailsComponent],
    templateUrl: './schedule.page.html',
    styleUrl: './schedule.page.scss',
    host: { '(document:keydown.escape)': 'closeDetails()' },
})
export class SchedulePage {
    private readonly _router = inject(Router);
    private readonly _store = inject(Store);
    private readonly _i18n = inject(I18nService);
    private readonly _service = inject(ReservationService);

    /** Query params bound by withComponentInputBinding(). */
    readonly day = input<string | undefined>();
    readonly id = input<string | undefined>();

    protected readonly types = TYPES;
    protected readonly user = this._store.selectSignal(currentUserSelector);
    protected readonly loading = this._store.selectSignal(loadingReservationsSelector);

    protected readonly selectedDay = computed(() => {
        const day = this.day();
        return day && DAY_PATTERN.test(day) ? day : todayString();
    });
    protected readonly isToday = computed(() => this.selectedDay() === todayString());
    protected readonly isPast = computed(() => isPastDay(this.selectedDay()));

    protected readonly dayReservations = computed(() => this._service.byDay(this.selectedDay()));
    protected readonly busyDays = computed(() => new Set(this._service.reservations().map(r => r.date)));
    protected readonly selected = computed(() => this._service.reservations().find(r => r.id === this.id()) ?? null);

    protected readonly summary = computed(() => {
        const list = this.dayReservations();
        return {
            total: list.length,
            pending: list.filter(r => r.status !== ReservationStatus.APPROVED).length,
        };
    });

    protected readonly title = computed(() => this._i18n.formatDate(this.selectedDay(), { weekday: 'long', day: 'numeric', month: 'long' }));

    selectDay(day: string): void {
        this._navigate({ day: day === todayString() ? null : day, id: null });
    }

    goToday(): void {
        this.selectDay(todayString());
    }

    open(reservation: ReservationModel): void {
        this._navigate({ id: reservation.id });
    }

    closeDetails(): void {
        if (this.id()) this._navigate({ id: null });
    }

    bookSlot(slot: SlotPick): void {
        this._router.navigate(['/book'], { queryParams: { date: this.selectedDay(), start: slot.start, place: slot.place } });
    }

    private _navigate(queryParams: Record<string, string | null>): void {
        this._router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
    }
}

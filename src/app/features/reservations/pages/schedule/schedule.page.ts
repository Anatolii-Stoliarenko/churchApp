import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { addDays, isPastDay, parseDayString, startOfWeek, toDayString, todayString } from '@shared/utils/date.utils';
import { AuthStore } from '@features/auth/store/auth.store';
import { ReservationsStore } from '../../store/reservations.store';
import { ReservationService } from '../../services/reservation.service';
import { ReservationModel, ReservationStatus, TYPES } from '../../models/reservations.model';
import { WeekStripComponent } from '../../ui/week-strip/week-strip.component';
import { DayGridComponent, SlotPick } from '../../ui/day-grid/day-grid.component';
import { ReservationDetailsComponent } from '../../ui/reservation-details/reservation-details.component';
import { MonthCalendarComponent } from '../../ui/month-calendar/month-calendar.component';
import { DayAgendaComponent } from '../../ui/day-agenda/day-agenda.component';
import { MonthPickerComponent } from '../../ui/month-picker/month-picker.component';
import { mediaQuery, PHONE_QUERY } from '@shared/utils/media-query';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { PageHeaderComponent } from '@shared/ui/molecules/page-header/page-header.component';
import { TypeLabelComponent } from '@shared/ui/molecules/type-label/type-label.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Month or day schedule. On phones the hour grid does not fit, so there is only the month:
 * a tapped day lists its reservations under the calendar. State lives in the URL (?view=&day=&id=) so it survives reloads and can be shared. */
@Component({
    selector: 'app-schedule-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        SegmentedComponent,
        TypeLabelComponent,
        PageHeaderComponent,
        ButtonComponent,
        RouterLink,
        TranslatePipe,
        IconComponent,
        WeekStripComponent,
        DayGridComponent,
        MonthCalendarComponent,
        DayAgendaComponent,
        MonthPickerComponent,
        ReservationDetailsComponent,
    ],
    templateUrl: './schedule.page.html',
    styleUrl: './schedule.page.scss',
    host: { '(document:keydown.escape)': 'closeDetails()' },
})
export class SchedulePage {
    private readonly _router = inject(Router);
    private readonly _store = inject(ReservationsStore);
    private readonly _i18n = inject(I18nService);
    private readonly _service = inject(ReservationService);

    /** Query params bound by withComponentInputBinding(). */
    readonly day = input<string | undefined>();
    readonly id = input<string | undefined>();
    readonly view = input<string | undefined>();

    protected readonly views = ['day', 'month'] as const;
    protected readonly phone = mediaQuery(PHONE_QUERY);
    protected readonly isMonth = computed(() => this.phone() || this.view() !== 'day');

    protected readonly types = TYPES;
    protected readonly user = inject(AuthStore).user;
    protected readonly loading = this._store.loading;

    protected readonly selectedDay = computed(() => {
        const day = this.day();
        return day && DAY_PATTERN.test(day) ? day : todayString();
    });
    protected readonly isToday = computed(() =>
        this.isMonth() ? this.selectedDay().slice(0, 7) === todayString().slice(0, 7) : this.selectedDay() === todayString(),
    );
    protected readonly isPast = computed(() => isPastDay(this.selectedDay()));

    protected readonly dayReservations = computed(() => this._service.byDay(this.selectedDay()));
    protected readonly monthReservations = computed(() => {
        const prefix = this.selectedDay().slice(0, 7);
        return this._service.reservations().filter(r => r.date.startsWith(prefix));
    });
    protected readonly busyDays = computed(() => new Set(this._service.reservations().map(r => r.date)));
    protected readonly selected = computed(() => this._service.reservations().find(r => r.id === this.id()) ?? null);

    protected readonly summary = computed(() => {
        const list = this.isMonth() ? this.monthReservations() : this.dayReservations();
        return {
            total: list.length,
            pending: list.filter(r => r.status !== ReservationStatus.APPROVED).length,
        };
    });

    protected readonly title = computed(() =>
        this.isMonth()
            ? this._i18n.formatDate(this.selectedDay(), { month: 'long', year: 'numeric' })
            : this._i18n.formatDate(this.selectedDay(), { weekday: 'long', day: 'numeric', month: 'long' }),
    );

    selectDay(day: string): void {
        this._navigate({ day: day === todayString() ? null : day, id: null });
    }

    setView(view: 'day' | 'month'): void {
        this._navigate({ view: view === 'day' ? 'day' : null, id: null });
    }

    /** Month view (the default): a tapped day opens in the day view; on phones it is listed under the calendar. */
    openDay(day: string): void {
        if (this.phone()) {
            this.selectDay(day);
            return;
        }
        this._navigate({ view: 'day', day: day === todayString() ? null : day, id: null });
    }

    moveMonth(step: number): void {
        const date = parseDayString(this.selectedDay());
        date.setDate(1);
        date.setMonth(date.getMonth() + step);
        this.goToMonth(toDayString(date).slice(0, 7));
    }

    /** 'yyyy-MM'; back in the current month the day list shows today, not the 1st. */
    goToMonth(month: string): void {
        this.selectDay(month === todayString().slice(0, 7) ? todayString() : `${month}-01`);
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

    constructor() {
        // Only the visible month (month view) or week (day view, can span two months) is fetched.
        effect(() => {
            const day = this.selectedDay();
            const days = this.isMonth() ? [day] : [startOfWeek(day), addDays(startOfWeek(day), 6)];
            untracked(() => this._store.ensureDays(days));
        });
    }

    bookSlot(slot: SlotPick): void {
        this._router.navigate(['/book'], { queryParams: { date: this.selectedDay(), start: slot.start, place: slot.place } });
    }

    private _navigate(queryParams: Record<string, string | null>): void {
        this._router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
    }
}

import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { endSlotsAfter, halfHourSlots, isPastDay, toMinutes, todayString } from '@shared/utils/date.utils';
import { AuthStore } from '@features/auth/store/auth.store';
import { ReservationsStore } from '../../store/reservations.store';
import { BookingConflict, BookingRequest, PLACES, PlaceType, ReservationType, TYPES } from '../../models/reservations.model';
import { DAY_END_HOUR, DAY_START_HOUR, MAX_REPEAT_WEEKS, ReservationService } from '../../services/reservation.service';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { PageHeaderComponent } from '@shared/ui/molecules/page-header/page-header.component';
import { BadgeComponent } from '@shared/ui/atoms/badge/badge.component';
import { TypeLabelComponent } from '@shared/ui/molecules/type-label/type-label.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';

type Step = 1 | 2 | 3;

/** Three-step booking: when → which rooms → details. */
@Component({
    selector: 'app-booking-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        SegmentedComponent,
        TypeLabelComponent,
        BadgeComponent,
        PageHeaderComponent,
        ButtonComponent,
        FormsModule,
        TranslatePipe,
        TranslateValuePipe,
        IconComponent,
    ],
    templateUrl: './booking.page.html',
    styleUrl: './booking.page.scss',
})
export class BookingPage implements OnInit {
    private readonly _service = inject(ReservationService);
    private readonly _reservations = inject(ReservationsStore);
    private readonly _router = inject(Router);
    private readonly _i18n = inject(I18nService);

    /** Optional prefill from the schedule (?date=&start=&place=). */
    readonly date = input<string | undefined>();
    readonly start = input<string | undefined>();
    readonly place = input<string | undefined>();

    protected readonly user = inject(AuthStore).user;
    protected readonly canRepeat = computed(() => this._service.canRepeat(this.user()));
    protected readonly willBeApproved = computed(() => this._service.initialStatus(this.user()) === 'Approved');

    protected readonly places = PLACES;
    protected readonly types = TYPES;
    protected readonly today = todayString();
    protected readonly startSlots = halfHourSlots(DAY_START_HOUR, DAY_END_HOUR);
    protected readonly weekOptions = Array.from({ length: MAX_REPEAT_WEEKS }, (_, i) => i + 1);
    protected readonly durations = [60, 90, 120, 180];

    protected readonly step = signal<Step>(1);
    protected readonly form = signal<BookingRequest>({
        date: todayString(),
        startHour: '18:00',
        endHour: '19:00',
        places: [],
        type: ReservationType.PL,
        comments: '',
        weeks: 1,
    });
    protected readonly submitted = signal(false);
    protected readonly conflicts = signal<BookingConflict[]>([]);

    protected readonly endSlots = computed(() => endSlotsAfter(this.form().startHour, DAY_END_HOUR));
    protected readonly dates = computed(() => this._service.bookingDates(this.form()));

    protected readonly timeError = computed(() => {
        const f = this.form();
        if (!f.date || isPastDay(f.date)) return 'booking.pastDate';
        if (toMinutes(f.endHour, true) <= toMinutes(f.startHour)) return 'booking.pickTime';
        return '';
    });

    /** Availability of each room for the chosen time (all repeated weeks). */
    protected readonly roomStates = computed(() => {
        const f = this.form();
        const dates = this.dates();
        return PLACES.map(place => {
            const clashes = dates.flatMap(date => this._service.overlapping(date, place, f.startHour, f.endHour));
            return { place, busy: clashes.length > 0, clashes };
        });
    });

    protected readonly liveConflicts = computed(() => this._service.findConflicts(this.form()));
    protected readonly requestCount = computed(() => this.dates().length * this.form().places.length);

    protected readonly stepValid = computed(() => {
        switch (this.step()) {
            case 1:
                return !this.timeError();
            case 2:
                return this.form().places.length > 0 && !this.liveConflicts().length;
            default:
                return !this.liveConflicts().length;
        }
    });

    constructor() {
        // Conflicts are checked against the months the booking falls in.
        effect(() => {
            const dates = this.dates();
            untracked(() => this._reservations.ensureDays(dates));
        });
    }

    ngOnInit(): void {
        const date = this.date();
        const start = this.start();
        const place = this.place() as PlaceType | undefined;
        this.form.update(f => {
            const next = { ...f };
            if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && !isPastDay(date)) next.date = date;
            if (start && this.startSlots.includes(start)) {
                next.startHour = start;
                next.endHour = endSlotsAfter(start, DAY_END_HOUR)[1] ?? endSlotsAfter(start, DAY_END_HOUR)[0];
            }
            if (place && PLACES.includes(place)) next.places = [place];
            return next;
        });
    }

    patch(patch: Partial<BookingRequest>): void {
        this.form.update(f => ({ ...f, ...patch }));
        this.conflicts.set([]);
    }

    setStart(startHour: string): void {
        const f = this.form();
        const length = Math.max(toMinutes(f.endHour, true) - toMinutes(f.startHour), 30);
        const ends = endSlotsAfter(startHour, DAY_END_HOUR);
        const wanted = ends.find(end => toMinutes(end, true) - toMinutes(startHour) === length) ?? ends[ends.length - 1];
        this.patch({ startHour, endHour: wanted });
    }

    setDuration(minutes: number): void {
        const f = this.form();
        const end = endSlotsAfter(f.startHour, DAY_END_HOUR).find(slot => toMinutes(slot, true) - toMinutes(f.startHour) === minutes);
        if (end) this.patch({ endHour: end });
    }

    duration(): number {
        const f = this.form();
        return toMinutes(f.endHour, true) - toMinutes(f.startHour);
    }

    togglePlace(place: PlaceType): void {
        const places = this.form().places;
        this.patch({ places: places.includes(place) ? places.filter(p => p !== place) : [...places, place] });
    }

    next(): void {
        if (!this.stepValid()) return;
        if (this.step() < 3) this.step.update(s => (s + 1) as Step);
    }

    back(): void {
        if (this.step() > 1) this.step.update(s => (s - 1) as Step);
    }

    goTo(step: Step): void {
        if (step < this.step()) this.step.set(step);
    }

    submit(): void {
        const conflicts = this._service.book(this.form());
        this.conflicts.set(conflicts);
        if (conflicts.length) {
            this.step.set(2);
            return;
        }
        this.submitted.set(true);
        this._router.navigate(['/schedule'], { queryParams: { view: 'day', day: this.form().date === todayString() ? null : this.form().date } });
    }

    protected formatDate(day: string, long = false): string {
        return this._i18n.formatDate(
            day,
            long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' },
        );
    }

    protected formatDuration(minutes: number): string {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        return m ? `${h}:${String(m).padStart(2, '0')} h` : `${h} h`;
    }

    protected displayEnd(end: string): string {
        return end === '00:00' ? '24:00' : end;
    }
}

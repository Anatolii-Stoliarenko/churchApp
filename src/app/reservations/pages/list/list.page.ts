import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '../../../core/i18n/translate.pipe';
import { IconComponent } from '../../../core/ui/icon.component';
import { addDays, todayString, toMinutes } from '../../../core/utils/date.utils';
import { normalize } from '../../../core/utils/text.utils';
import { currentUserSelector } from '../../../auth/store/auth.selectors';
import { loadingReservationsSelector } from '../../store/reservations.selectors';
import { ReservationService } from '../../services/reservation.service';
import { DayReservations, PLACES, PlaceType, ReservationStatus, ReservationType, STATUSES, TYPES } from '../../models/reservations.model';

type Range = 'upcoming' | 'week' | 'month' | 'past' | 'all';

/** Filtered list of reservations grouped by day. Upcoming ranges load from today on; past and all load everything. */
@Component({
    selector: 'app-list-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, TranslatePipe, TranslateValuePipe, IconComponent],
    templateUrl: './list.page.html',
    styleUrl: './list.page.scss',
})
export class ListPage {
    private readonly _service = inject(ReservationService);
    private readonly _router = inject(Router);
    private readonly _i18n = inject(I18nService);
    private readonly _store = inject(Store);

    protected readonly places = PLACES;
    protected readonly types = TYPES;
    protected readonly statuses = STATUSES;
    protected readonly ranges: Range[] = ['upcoming', 'week', 'month', 'past', 'all'];

    protected readonly user = this._store.selectSignal(currentUserSelector);
    protected readonly loading = this._store.selectSignal(loadingReservationsSelector);

    protected readonly search = signal('');
    protected readonly range = signal<Range>('upcoming');
    protected readonly placeFilter = signal<PlaceType[]>([]);
    protected readonly typeFilter = signal<ReservationType[]>([]);
    protected readonly statusFilter = signal<ReservationStatus[]>([]);
    protected readonly mineOnly = signal(false);
    protected readonly filtersOpen = signal(false);

    protected readonly activeFilters = computed(
        () => this.placeFilter().length + this.typeFilter().length + this.statusFilter().length + (this.mineOnly() ? 1 : 0),
    );

    protected readonly filtered = computed(() => {
        const today = todayString();
        const range = this.range();
        const query = normalize(this.search().trim());
        const places = this.placeFilter();
        const types = this.typeFilter();
        const statuses = this.statusFilter();
        const mine = this.mineOnly() ? this.user()?.id : null;

        return this._service
            .reservations()
            .filter(r => {
                if (range === 'upcoming' && r.date < today) return false;
                if (range === 'past' && r.date >= today) return false;
                if (range === 'week' && (r.date < today || r.date > addDays(today, 6))) return false;
                if (range === 'month' && (r.date < today || r.date > addDays(today, 30))) return false;
                if (places.length && !places.includes(r.place)) return false;
                if (types.length && !types.includes(r.type ?? ReservationType.OTHER)) return false;
                if (statuses.length && !statuses.includes(r.status ?? ReservationStatus.PENDING)) return false;
                if (mine && r.user?.id !== mine) return false;
                if (query) {
                    const haystack = normalize([r.comments, r.user?.name, r.user?.email, r.place, this._i18n.value('places', r.place)].join(' '));
                    if (!haystack.includes(query)) return false;
                }
                return true;
            })
            .sort((a, b) => {
                const byDate = range === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
                return byDate || toMinutes(a.startHour) - toMinutes(b.startHour);
            });
    });

    protected readonly groups = computed<DayReservations[]>(() => {
        const groups = new Map<string, DayReservations>();
        for (const reservation of this.filtered()) {
            const group = groups.get(reservation.date) ?? { date: reservation.date, reservations: [] };
            group.reservations.push(reservation);
            groups.set(reservation.date, group);
        }
        return [...groups.values()];
    });

    constructor() {
        effect(() => {
            const range = this.range();
            untracked(() => (range === 'past' || range === 'all' ? this._service.ensureAll() : this._service.ensureFrom(todayString())));
        });
    }

    toggle<T>(list: WritableSignal<T[]>, value: T): void {
        list.update(items => (items.includes(value) ? items.filter(item => item !== value) : [...items, value]));
    }

    clearFilters(): void {
        this.placeFilter.set([]);
        this.typeFilter.set([]);
        this.statusFilter.set([]);
        this.mineOnly.set(false);
        this.search.set('');
    }

    open(id: string, date: string): void {
        this._router.navigate(['/schedule'], { queryParams: { view: 'day', day: date, id } });
    }

    protected dayLabel(date: string): string {
        const today = todayString();
        if (date === today) return this._i18n.t('common.today');
        if (date === addDays(today, 1)) return this._i18n.t('common.tomorrow');
        return this._i18n.formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
}

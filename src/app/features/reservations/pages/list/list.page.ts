import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    signal,
    untracked,
    viewChild,
    WritableSignal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { debounceTime, retry, Subscription, throwError, timer } from 'rxjs';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ToastService } from '@core/services/toast.service';
import { addDays, todayString } from '@shared/utils/date.utils';
import { errorMessage, isTransient } from '@shared/utils/error.utils';
import { currentUserSelector } from '@features/auth/store/auth.selectors';
import { revisionSelector } from '../../store/reservations.selectors';
import { ReservationService } from '../../services/reservation.service';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { PageHeaderComponent } from '@shared/ui/molecules/page-header/page-header.component';
import { StatusBadgeComponent } from '@shared/ui/molecules/status-badge/status-badge.component';
import { TypeLabelComponent } from '@shared/ui/molecules/type-label/type-label.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';
import { EmptyStateComponent } from '@shared/ui/molecules/empty-state/empty-state.component';
import {
    DayReservations,
    PLACES,
    PlaceType,
    ReservationListQuery,
    ReservationModel,
    ReservationStatus,
    ReservationType,
    STATUSES,
    TYPES,
} from '../../models/reservations.model';

type Range = 'upcoming' | 'week' | 'month' | 'past' | 'all';

/** Rows per request; the next page loads when the end of the list scrolls into view. */
const PAGE_SIZE = 50;

/** Reservation list, loaded page by page. Filtering, search and sorting are done by the API. */
@Component({
    selector: 'app-list-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        EmptyStateComponent,
        SegmentedComponent,
        TypeLabelComponent,
        StatusBadgeComponent,
        PageHeaderComponent,
        ButtonComponent,
        FormsModule,
        TranslatePipe,
        TranslateValuePipe,
        IconComponent,
    ],
    templateUrl: './list.page.html',
    styleUrl: './list.page.scss',
})
export class ListPage {
    private readonly _service = inject(ReservationService);
    private readonly _router = inject(Router);
    private readonly _i18n = inject(I18nService);
    private readonly _toast = inject(ToastService);
    private readonly _store = inject(Store);

    protected readonly places = PLACES;
    protected readonly types = TYPES;
    protected readonly statuses = STATUSES;
    protected readonly ranges: Range[] = ['upcoming', 'week', 'month', 'past', 'all'];

    protected readonly user = this._store.selectSignal(currentUserSelector);
    private readonly _revision = this._store.selectSignal(revisionSelector);

    protected readonly search = signal('');
    protected readonly range = signal<Range>('upcoming');
    protected readonly placeFilter = signal<PlaceType[]>([]);
    protected readonly typeFilter = signal<ReservationType[]>([]);
    protected readonly statusFilter = signal<ReservationStatus[]>([]);
    protected readonly mineOnly = signal(false);
    protected readonly filtersOpen = signal(false);

    protected readonly items = signal<ReservationModel[]>([]);
    protected readonly total = signal(0);
    protected readonly hasMore = signal(false);
    protected readonly loading = signal(false);

    private readonly _sentinel = viewChild<ElementRef<HTMLElement>>('sentinel');
    private readonly _searchText = toSignal(toObservable(this.search).pipe(debounceTime(300)), { initialValue: '' });
    private _request?: Subscription;

    protected readonly activeFilters = computed(
        () => this.placeFilter().length + this.typeFilter().length + this.statusFilter().length + (this.mineOnly() ? 1 : 0),
    );

    private readonly _query = computed<ReservationListQuery>(() => {
        const today = todayString();
        const query: ReservationListQuery = {
            place: this.placeFilter(),
            type: this.typeFilter(),
            status: this.statusFilter(),
            mine: this.mineOnly() && !!this.user(),
            q: this._searchText().trim(),
        };
        switch (this.range()) {
            case 'upcoming':
                return { ...query, from: today };
            case 'week':
                return { ...query, from: today, to: addDays(today, 6) };
            case 'month':
                return { ...query, from: today, to: addDays(today, 30) };
            case 'past':
                return { ...query, to: addDays(today, -1), order: 'desc' };
            case 'all':
                return query;
        }
    });

    protected readonly groups = computed<DayReservations[]>(() => {
        const groups = new Map<string, DayReservations>();
        for (const reservation of this.items()) {
            const group = groups.get(reservation.date) ?? { date: reservation.date, reservations: [] };
            group.reservations.push(reservation);
            groups.set(reservation.date, group);
        }
        return [...groups.values()];
    });

    constructor() {
        // A new query, a saved change or another user (e-mails, "mine") starts again from the first page.
        effect(() => {
            const query = this._query();
            this._revision();
            this.user();
            untracked(() => this._load(query, 0));
        });

        // Infinite scroll: load the next page when the end of the list becomes visible.
        const observer = new IntersectionObserver(
            entries => {
                if (entries.some(entry => entry.isIntersecting)) this.loadMore();
            },
            { rootMargin: '400px' },
        );
        effect(() => {
            const sentinel = this._sentinel()?.nativeElement;
            observer.disconnect();
            if (sentinel) observer.observe(sentinel);
        });
        inject(DestroyRef).onDestroy(() => {
            observer.disconnect();
            this._request?.unsubscribe();
        });
    }

    loadMore(): void {
        if (this.hasMore() && !this.loading()) this._load(this._query(), this.items().length);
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

    private _load(query: ReservationListQuery, offset: number): void {
        // A newer request (other filters) replaces the one still running.
        this._request?.unsubscribe();
        this.loading.set(true);
        this._request = this._service
            .getPage(query, offset, PAGE_SIZE)
            .pipe(retry({ count: 2, delay: (error, attempt) => (isTransient(error) ? timer(attempt * 800) : throwError(() => error)) }))
            .subscribe({
                next: response => {
                    const page = response.reservations ?? [];
                    this.items.update(list => (offset ? [...list, ...page] : page));
                    this.total.set(response.total ?? offset + page.length);
                    this.hasMore.set(!!response.hasMore);
                    this.loading.set(false);
                },
                error: (error: unknown) => {
                    this.loading.set(false);
                    this.hasMore.set(false);
                    const message = errorMessage(error);
                    // An expired session is reported by the auth interceptor.
                    if (!(error instanceof HttpErrorResponse && error.status === 401)) {
                        this._toast.error(message || this._i18n.t('toast.error'));
                    }
                },
            });
    }
}

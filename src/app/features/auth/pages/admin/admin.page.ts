import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ConfirmService } from '@shared/ui/organisms/confirm-dialog/confirm.service';
import { ToastService } from '@core/services/toast.service';
import { errorMessage } from '@shared/utils/error.utils';
import { initials, normalize } from '@shared/utils/text.utils';
import { todayString } from '@shared/utils/date.utils';
import { ReservationService } from '@features/reservations/services/reservation.service';
import { ReservationModel, ReservationStatus } from '@features/reservations/models/reservations.model';
import { UpdateUserPayload, UserRole } from '../../models/auth.model';
import { UsersService } from '../../services/users.service';
import { AuthStore } from '../../store/auth.store';
import { ReservationsStore } from '@features/reservations/store/reservations.store';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { PageHeaderComponent } from '@shared/ui/molecules/page-header/page-header.component';
import { BadgeComponent } from '@shared/ui/atoms/badge/badge.component';
import { TypeDotComponent } from '@shared/ui/atoms/type-dot/type-dot.component';
import { AvatarComponent } from '@shared/ui/atoms/avatar/avatar.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';
import { EmptyStateComponent } from '@shared/ui/molecules/empty-state/empty-state.component';

interface UserRow {
    id: string;
    name: string;
    email: string;
    role: string;
    initials: string;
    total: number;
    pending: number;
    upcoming: ReservationModel[];
    last: string;
    blockedUntil: string | null;
    /** True when the account comes from GET /users and can be managed. */
    managed: boolean;
}

/** Accounts from GET /users merged with reservation statistics. Falls back to people found in reservations on an older API. */
@Component({
    selector: 'app-admin-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        EmptyStateComponent,
        SegmentedComponent,
        AvatarComponent,
        TypeDotComponent,
        BadgeComponent,
        PageHeaderComponent,
        ButtonComponent,
        FormsModule,
        TranslatePipe,
        TranslateValuePipe,
        IconComponent,
    ],
    templateUrl: './admin.page.html',
    styleUrl: './admin.page.scss',
})
export class AdminPage implements OnInit {
    private readonly _service = inject(ReservationService);
    private readonly _reservations = inject(ReservationsStore);
    private readonly _router = inject(Router);
    private readonly _i18n = inject(I18nService);
    private readonly _confirm = inject(ConfirmService);
    private readonly _toast = inject(ToastService);
    protected readonly accounts = inject(UsersService);
    protected readonly me = inject(AuthStore).user;

    protected readonly roles = [UserRole.USER, UserRole.MODERATOR, UserRole.ADMIN];
    protected readonly search = signal('');
    protected readonly selectedId = signal<string | null>(null);
    protected readonly busy = signal(false);

    protected readonly users = computed<UserRow[]>(() => {
        const today = todayString();
        const now = new Date().toISOString();
        const rows = new Map<string, UserRow>();
        const empty = (id: string, name: string, email: string, role: string): UserRow => ({
            id,
            name,
            email,
            role,
            initials: initials(name || email),
            total: 0,
            pending: 0,
            upcoming: [],
            last: '',
            blockedUntil: null,
            managed: false,
        });

        for (const a of this.accounts.users()) {
            rows.set(a.id, { ...empty(a.id, a.name, a.email, a.role), managed: true, blockedUntil: a.lockUntil && a.lockUntil > now ? a.lockUntil : null });
        }
        for (const r of this._service.reservations()) {
            const u = r.user;
            if (!u?.id) continue;
            // Without the users endpoint, people are derived from reservations.
            const row =
                rows.get(u.id) ?? (this.accounts.supported() ? undefined : empty(u.id, u.name || u.email || '', u.email ?? '', u.role ?? UserRole.USER));
            if (!row) continue;
            row.total++;
            if (r.status !== ReservationStatus.APPROVED) row.pending++;
            if (r.date >= today) row.upcoming.push(r);
            if (r.date > row.last) row.last = r.date;
            rows.set(u.id, row);
        }
        return [...rows.values()]
            .map(row => ({ ...row, upcoming: row.upcoming.sort((a, b) => a.date.localeCompare(b.date) || a.startHour.localeCompare(b.startHour)) }))
            .sort((a, b) => a.name.localeCompare(b.name, this._i18n.locale()));
    });

    protected readonly filtered = computed(() => {
        const query = normalize(this.search().trim());
        return query ? this.users().filter(u => normalize(`${u.name} ${u.email}`).includes(query)) : this.users();
    });

    protected readonly selected = computed(() => this.users().find(u => u.id === this.selectedId()) ?? null);
    protected readonly isSelf = computed(() => this.selected()?.id === this.me()?.id);

    ngOnInit(): void {
        this.accounts.load();
        // Statistics need every reservation.
        this._reservations.ensureAll();
    }

    protected formatDate(day: string): string {
        return day ? this._i18n.formatDate(day, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    }

    protected formatStamp(iso: string): string {
        return new Intl.DateTimeFormat(this._i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    }

    openReservation(r: ReservationModel): void {
        this._router.navigate(['/schedule'], { queryParams: { view: 'day', day: r.date, id: r.id } });
    }

    setRole(user: UserRow, role: UserRole): void {
        if (role !== user.role) this._update(user, { role }, 'admin.roleChanged');
    }

    async block(user: UserRow, days: number): Promise<void> {
        const confirmed = await this._confirm.ask({
            title: this._i18n.t('admin.blockTitle', { name: user.name }),
            message: this._i18n.t('admin.blockBody', { days }),
            confirmLabel: this._i18n.t('admin.banFor', { days }),
            cancelLabel: this._i18n.t('common.cancel'),
            danger: true,
        });
        if (confirmed) this._update(user, { blockDays: days }, 'admin.blocked');
    }

    unblock(user: UserRow): void {
        this._update(user, { blockDays: 0 }, 'admin.unblocked');
    }

    private _update(user: UserRow, payload: UpdateUserPayload, successKey: string): void {
        this.busy.set(true);
        this.accounts.update(user.id, payload).subscribe({
            next: () => {
                this.busy.set(false);
                this._toast.success(this._i18n.t(successKey, { name: user.name }));
            },
            error: (error: unknown) => {
                this.busy.set(false);
                this._toast.error(errorMessage(error) || this._i18n.t('toast.error'));
            },
        });
    }
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '../../../core/i18n/translate.pipe';
import { IconComponent } from '../../../core/ui/icon.component';
import { initials, normalize } from '../../../core/utils/text.utils';
import { todayString } from '../../../core/utils/date.utils';
import { ReservationService } from '../../../reservations/services/reservation.service';
import { ReservationModel, ReservationStatus } from '../../../reservations/models/reservations.model';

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
}

/**
 * The API has no users endpoint yet (docs/PROGRESS.md, B1), so people are derived from reservations.
 * Account actions are shown but disabled until the backend supports them.
 */
@Component({
    selector: 'app-admin-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, TranslatePipe, TranslateValuePipe, IconComponent],
    templateUrl: './admin.page.html',
    styleUrl: './admin.page.scss',
})
export class AdminPage {
    private readonly _service = inject(ReservationService);
    private readonly _router = inject(Router);
    private readonly _i18n = inject(I18nService);

    protected readonly search = signal('');
    protected readonly selectedId = signal<string | null>(null);

    protected readonly users = computed<UserRow[]>(() => {
        const today = todayString();
        const map = new Map<string, UserRow>();
        for (const r of this._service.reservations()) {
            const u = r.user;
            if (!u?.id) continue;
            const row =
                map.get(u.id) ??
                ({
                    id: u.id,
                    name: u.name || u.email,
                    email: u.email,
                    role: u.role,
                    initials: initials(u.name || u.email || ''),
                    total: 0,
                    pending: 0,
                    upcoming: [],
                    last: '',
                } satisfies UserRow);
            row.total++;
            if (r.status !== ReservationStatus.APPROVED) row.pending++;
            if (r.date >= today) row.upcoming.push(r);
            if (r.date > row.last) row.last = r.date;
            map.set(u.id, row);
        }
        return [...map.values()]
            .map(row => ({ ...row, upcoming: row.upcoming.sort((a, b) => a.date.localeCompare(b.date) || a.startHour.localeCompare(b.startHour)) }))
            .sort((a, b) => a.name.localeCompare(b.name, this._i18n.locale()));
    });

    protected readonly filtered = computed(() => {
        const query = normalize(this.search().trim());
        return query ? this.users().filter(u => normalize(`${u.name} ${u.email}`).includes(query)) : this.users();
    });

    protected readonly selected = computed(() => this.users().find(u => u.id === this.selectedId()) ?? null);

    protected formatDate(day: string): string {
        return day ? this._i18n.formatDate(day, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    }

    openReservation(r: ReservationModel): void {
        this._router.navigate(['/schedule'], { queryParams: { day: r.date, id: r.id } });
    }
}

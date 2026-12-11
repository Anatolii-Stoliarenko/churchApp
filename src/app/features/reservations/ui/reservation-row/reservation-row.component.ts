import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslateValuePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { StatusBadgeComponent } from '@shared/ui/molecules/status-badge/status-badge.component';
import { ReservationModel } from '../../models/reservations.model';

/**
 * Organism: one reservation as a tappable row (time, type bar, title, room and author, status).
 * Placed on a native button: `<button type="button" appReservationRow [reservation]="r" (click)="…">`.
 */
@Component({
    selector: 'button[appReservationRow]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslateValuePipe, IconComponent, StatusBadgeComponent],
    template: `
        @let r = reservation();
        <span class="time"
            >{{ r.startHour }}<span class="muted">{{ r.endHour }}</span></span
        >
        <span class="bar" [class]="'bar bar--' + (r.type ?? 'Other')"></span>
        <span class="main">
            <span class="title">{{ r.comments || (r.type ?? 'Other' | tv: 'types') }}</span>
            <span class="meta">{{ r.place | tv: 'places' }} · {{ r.user.name }}</span>
        </span>
        <app-status-badge [status]="r.status" />
        <app-icon class="chevron" name="chevronRight" [size]="18" />
    `,
    styleUrl: './reservation-row.component.scss',
    host: { '[class.is-selected]': 'selected()' },
})
export class ReservationRowComponent {
    readonly reservation = input.required<ReservationModel>();
    readonly selected = input(false);
}

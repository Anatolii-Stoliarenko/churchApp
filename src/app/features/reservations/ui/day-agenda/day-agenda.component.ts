import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ReservationModel } from '../../models/reservations.model';
import { ReservationRowComponent } from '../reservation-row/reservation-row.component';

/** Organism: reservations of one day as a list (used under the month calendar on phones). */
@Component({
    selector: 'app-day-agenda',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, ReservationRowComponent],
    template: `
        <h2 class="heading">
            <span>{{ label() }}</span>
            @if (reservations().length) {
                <span class="muted">{{ reservations().length }}</span>
            }
        </h2>
        @if (reservations().length) {
            <ul class="rows">
                @for (r of reservations(); track r.id) {
                    <li>
                        <button type="button" appReservationRow [reservation]="r" [selected]="r.id === selectedId()" (click)="pick.emit(r)"></button>
                    </li>
                }
            </ul>
        } @else {
            <p class="empty">
                {{ (loading() ? 'common.loading' : 'schedule.empty') | t }}
                <ng-content />
            </p>
        }
    `,
    styles: `
        :host {
            display: block;
        }

        .heading {
            display: flex;
            gap: 8px;
            align-items: baseline;
            margin: 0 0 8px;
            font-size: 15px;

            span:first-child::first-letter {
                text-transform: uppercase;
            }
        }

        .rows {
            list-style: none;
            margin: 0;
            padding: 0;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            overflow: hidden;

            li + li {
                border-top: 1px solid var(--border);
            }
        }

        .empty {
            margin: 0;
            padding: 20px 16px;
            text-align: center;
            font-size: 14px;
            color: var(--text-muted);
            border: 1px dashed var(--border-strong);
            border-radius: var(--radius-lg);
        }
    `,
})
export class DayAgendaComponent {
    private readonly _i18n = inject(I18nService);

    readonly day = input.required<string>();
    readonly reservations = input.required<ReservationModel[]>();
    readonly selectedId = input<string | null>(null);
    readonly loading = input(false);
    readonly pick = output<ReservationModel>();

    protected label(): string {
        return this._i18n.formatDate(this.day(), { weekday: 'long', day: 'numeric', month: 'long' });
    }
}

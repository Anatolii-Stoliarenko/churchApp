import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { addDays, parseDayString, startOfWeek, todayString } from '@shared/utils/date.utils';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';

/** Week navigation: 7 day chips with dots for days that have reservations. */
@Component({
    selector: 'app-week-strip',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, TranslatePipe, IconComponent],
    template: `
        <div class="strip">
            <button type="button" appButton size="icon" class="nav" (click)="move(-7)" [attr.aria-label]="'common.prevWeek' | t">
                <app-icon name="chevronLeft" [size]="18" />
            </button>
            <div class="days" role="group">
                @for (day of days(); track day.date) {
                    <button
                        type="button"
                        class="day"
                        [class.is-selected]="day.date === selected()"
                        [class.is-today]="day.isToday"
                        [attr.aria-pressed]="day.date === selected()"
                        [attr.aria-label]="day.label"
                        (click)="selectDay.emit(day.date)"
                    >
                        <span class="day__name">{{ day.weekday }}</span>
                        <span class="day__num">{{ day.num }}</span>
                        <span class="day__dot" [class.is-visible]="day.hasReservations"></span>
                    </button>
                }
            </div>
            <button type="button" appButton size="icon" class="nav" (click)="move(7)" [attr.aria-label]="'common.nextWeek' | t">
                <app-icon name="chevronRight" [size]="18" />
            </button>
        </div>
    `,
    styles: `
        :host {
            display: block;
        }
        .strip {
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .nav {
            border-color: var(--border);
        }
        .days {
            display: flex;
            gap: 6px;
        }
        .day {
            width: 48px;
            height: 58px;
            border-radius: var(--radius-md);
            border: 1px solid var(--border);
            background: transparent;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 1px;
            color: var(--text);
        }
        .day:hover {
            background: var(--surface-2);
        }
        .day.is-today:not(.is-selected) {
            border-color: var(--accent);
        }
        .day.is-selected {
            border-color: transparent;
            background: var(--accent);
            color: var(--accent-contrast);
        }
        .day__name {
            font-size: 11px;
            opacity: 0.85;
        }
        .day__num {
            font-size: 16px;
            font-weight: 600;
            font-family: var(--font-display);
        }
        .day__dot {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: transparent;
        }
        .day__dot.is-visible {
            background: currentColor;
            opacity: 0.7;
        }
        @media (max-width: 767px) {
            .strip {
                width: 100%;
            }
            .days {
                flex: 1;
                justify-content: space-between;
                gap: 2px;
            }
            .day {
                width: auto;
                flex: 1;
                min-width: 0;
                height: 54px;
            }
            .nav {
                display: none;
            }
        }
    `,
})
export class WeekStripComponent {
    private readonly _i18n = inject(I18nService);

    readonly selected = input.required<string>();
    readonly busyDays = input<Set<string>>(new Set());
    readonly selectDay = output<string>();

    protected readonly days = computed(() => {
        const monday = startOfWeek(this.selected());
        const names = this._i18n.weekdaysShort();
        const today = todayString();
        return Array.from({ length: 7 }, (_, i) => {
            const date = addDays(monday, i);
            return {
                date,
                weekday: names[i],
                num: parseDayString(date).getDate(),
                isToday: date === today,
                hasReservations: this.busyDays().has(date),
                label: this._i18n.formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
            };
        });
    });

    move(days: number): void {
        this.selectDay.emit(addDays(this.selected(), days));
    }
}

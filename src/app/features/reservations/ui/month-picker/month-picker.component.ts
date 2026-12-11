import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { todayString } from '@shared/utils/date.utils';

/**
 * Organism: the visible month as a button that opens a year and month picker,
 * so far months are one or two taps away instead of many arrow presses.
 */
@Component({
    selector: 'app-month-picker',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, IconComponent, ButtonComponent],
    template: `
        <button
            type="button"
            appButton
            size="sm"
            class="trigger"
            (click)="toggle()"
            [attr.aria-expanded]="open()"
            aria-haspopup="dialog"
            [attr.aria-label]="'calendar.pick' | t"
        >
            <span class="trigger__label">{{ label() }}</span>
            <app-icon name="chevronDown" [size]="16" />
        </button>

        @if (open()) {
            <div class="panel card" role="dialog" [attr.aria-label]="'calendar.pick' | t">
                <div class="years">
                    <button type="button" appButton size="icon" variant="ghost" (click)="year.set(year() - 1)" [attr.aria-label]="'calendar.prevYear' | t">
                        <app-icon name="chevronLeft" [size]="18" />
                    </button>
                    <strong class="years__value" aria-live="polite">{{ year() }}</strong>
                    <button type="button" appButton size="icon" variant="ghost" (click)="year.set(year() + 1)" [attr.aria-label]="'calendar.nextYear' | t">
                        <app-icon name="chevronRight" [size]="18" />
                    </button>
                </div>
                <div class="months">
                    @for (m of months(); track m.value) {
                        <button
                            type="button"
                            class="month"
                            [class.is-selected]="m.value === month().slice(0, 7)"
                            [class.is-current]="m.value === current"
                            [attr.aria-pressed]="m.value === month().slice(0, 7)"
                            (click)="choose(m.value)"
                        >
                            {{ m.label }}
                        </button>
                    }
                </div>
                <button type="button" appButton size="sm" variant="ghost" class="today" (click)="choose(current)">{{ 'calendar.thisMonth' | t }}</button>
            </div>
        }
    `,
    styles: `
        :host {
            position: relative;
            display: inline-flex;
        }

        .trigger {
            gap: 6px;
            font-weight: 600;
        }

        .trigger__label::first-letter {
            text-transform: uppercase;
        }

        .panel {
            position: absolute;
            z-index: 50;
            top: calc(100% + 6px);
            left: 50%;
            transform: translateX(-50%);
            width: 280px;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            box-shadow: var(--shadow-lg);
        }

        .years {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .years__value {
            font-family: var(--font-display);
            font-size: 17px;
            font-variant-numeric: tabular-nums;
        }

        .months {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 6px;
        }

        .month {
            height: 40px;
            border: 1px solid transparent;
            border-radius: var(--radius-sm);
            background: var(--surface-2);
            color: var(--text);
            font-size: 14px;
            text-transform: capitalize;

            &:hover {
                border-color: var(--border-strong);
            }

            &.is-current {
                border-color: var(--accent);
            }

            &.is-selected {
                background: var(--accent);
                color: var(--accent-contrast);
                font-weight: 600;
            }
        }

        .today {
            align-self: center;
        }
    `,
    host: {
        '(document:click)': 'onDocumentClick($event)',
        '(document:keydown.escape)': 'open.set(false)',
    },
})
export class MonthPickerComponent {
    private readonly _i18n = inject(I18nService);
    private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);

    /** Any day of the visible month ('yyyy-MM-dd'). */
    readonly month = input.required<string>();
    /** The chosen month as 'yyyy-MM'. */
    readonly pick = output<string>();

    protected readonly open = signal(false);
    protected readonly year = signal(0);
    protected readonly current = todayString().slice(0, 7);

    protected readonly label = computed(() => this._i18n.formatDate(this.month(), { month: 'long', year: 'numeric' }));
    protected readonly months = computed(() => {
        const year = this.year();
        const format = new Intl.DateTimeFormat(this._i18n.locale(), { month: 'short' });
        return Array.from({ length: 12 }, (_, i) => ({
            value: `${year}-${String(i + 1).padStart(2, '0')}`,
            label: format.format(new Date(year, i, 1)).replace('.', ''),
        }));
    });

    protected toggle(): void {
        if (!this.open()) this.year.set(Number(this.month().slice(0, 4)));
        this.open.update(open => !open);
    }

    protected choose(month: string): void {
        this.open.set(false);
        this.pick.emit(month);
    }

    protected onDocumentClick(event: MouseEvent): void {
        if (this.open() && !this._host.nativeElement.contains(event.target as Node)) this.open.set(false);
    }
}

import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '../../core/i18n/translate.pipe';
import { addDays, parseDayString, startOfWeek, todayString, toMinutes } from '../../core/utils/date.utils';
import { ReservationModel, ReservationStatus } from '../models/reservations.model';

/** Reservations shown in a day cell before "+N more". */
const VISIBLE_PER_DAY = 3;

interface MonthCell {
    date: string;
    num: number;
    inMonth: boolean;
    isToday: boolean;
    label: string;
    reservations: ReservationModel[];
    more: number;
}

/** Whole month as a Monday-first grid. Desktop shows reservation chips, phones show coloured dots. */
@Component({
    selector: 'app-month-calendar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, TranslateValuePipe],
    template: `
        <div class="month card">
            <div class="weekdays" aria-hidden="true">
                @for (name of weekdays(); track $index) {
                    <span>{{ name }}</span>
                }
            </div>
            <div class="grid" role="grid" [attr.aria-label]="title()">
                @for (week of weeks(); track week[0].date) {
                    <div class="week" role="row">
                        @for (cell of week; track cell.date) {
                            <div
                                class="cell"
                                role="gridcell"
                                [class.is-out]="!cell.inMonth"
                                [class.is-today]="cell.isToday"
                                [class.is-selected]="cell.date === selectedDay()"
                            >
                                <button type="button" class="cell__day" [attr.aria-label]="cell.label" (click)="pickDay.emit(cell.date)">
                                    <span class="cell__num">{{ cell.num }}</span>
                                    @if (cell.reservations.length) {
                                        <span class="dots" aria-hidden="true">
                                            @for (r of cell.reservations.slice(0, 4); track r.id) {
                                                <span
                                                    class="type-dot"
                                                    [class]="'type-dot type-dot--' + (r.type ?? 'Other')"
                                                    [class.is-pending]="isPending(r)"
                                                ></span>
                                            }
                                        </span>
                                        <span class="sr-only">{{ 'schedule.summary' | t: { count: cell.reservations.length } }}</span>
                                    }
                                </button>
                                <ul class="chips">
                                    @for (r of cell.reservations.slice(0, visible); track r.id) {
                                        <li>
                                            <button
                                                type="button"
                                                class="chip"
                                                [class]="'chip chip--' + (r.type ?? 'Other')"
                                                [class.is-pending]="isPending(r)"
                                                [class.is-selected]="r.id === selectedId()"
                                                [attr.title]="r.startHour + '–' + r.endHour + ' · ' + (r.place | tv: 'places') + ' · ' + (r.comments || '')"
                                                (click)="pick.emit(r)"
                                            >
                                                <span class="chip__time">{{ r.startHour }}</span>
                                                <span class="chip__title">{{ r.comments || (r.type | tv: 'types') }}</span>
                                            </button>
                                        </li>
                                    }
                                    @if (cell.more) {
                                        <li>
                                            <button type="button" class="more" (click)="pickDay.emit(cell.date)">
                                                {{ 'schedule.more' | t: { count: cell.more } }}
                                            </button>
                                        </li>
                                    }
                                </ul>
                            </div>
                        }
                    </div>
                }
            </div>
        </div>
    `,
    styles: `
        :host {
            display: block;
        }
        .month {
            padding: 0;
            overflow: hidden;
        }
        .weekdays,
        .week {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
        }
        .weekdays {
            border-bottom: 1px solid var(--border);
            span {
                padding: 10px 8px;
                font-size: 12px;
                font-weight: 600;
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.04em;
            }
        }
        .week + .week {
            border-top: 1px solid var(--border);
        }
        .cell {
            min-height: 118px;
            padding: 6px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            min-width: 0;
        }
        .cell + .cell {
            border-left: 1px solid var(--border);
        }
        .cell.is-out {
            background: var(--surface-2);
            .cell__num {
                color: var(--text-muted);
                opacity: 0.6;
            }
        }
        .cell__day {
            display: flex;
            align-items: center;
            gap: 6px;
            border: 0;
            background: transparent;
            color: var(--text);
            padding: 2px;
            border-radius: var(--radius-sm);
            text-align: left;
        }
        .cell__day:hover .cell__num {
            background: var(--surface-2);
        }
        .cell__num {
            min-width: 26px;
            height: 26px;
            padding: 0 4px;
            border-radius: 13px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 13px;
            font-weight: 600;
            font-family: var(--font-display);
        }
        .cell.is-today .cell__num {
            box-shadow: inset 0 0 0 1.5px var(--accent);
        }
        .cell.is-selected .cell__num {
            background: var(--accent);
            color: var(--accent-contrast);
        }
        .dots {
            display: none;
            gap: 3px;
            .type-dot {
                width: 6px;
                height: 6px;
            }
            .type-dot.is-pending {
                background: transparent;
                box-shadow: inset 0 0 0 1.5px var(--text-muted);
            }
        }
        .chips {
            list-style: none;
            margin: 0;
            padding: 0;
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
        }
        .chip {
            width: 100%;
            display: flex;
            gap: 5px;
            align-items: baseline;
            padding: 3px 6px;
            border-radius: var(--radius-sm);
            border: 1px solid transparent;
            border-left: 3px solid var(--type-other);
            background: var(--type-other-soft);
            color: var(--text);
            font-size: 12px;
            text-align: left;
            min-width: 0;
        }
        .chip--PL {
            border-left-color: var(--type-pl);
            background: var(--type-pl-soft);
        }
        .chip--UA {
            border-left-color: var(--type-ua);
            background: var(--type-ua-soft);
        }
        .chip.is-pending {
            background: transparent;
            border-style: dashed;
            border-color: var(--text-muted);
            border-left-style: solid;
        }
        .chip.is-selected {
            outline: 2px solid var(--accent);
            outline-offset: 1px;
        }
        .chip:hover {
            filter: brightness(1.15);
        }
        .chip__time {
            font-variant-numeric: tabular-nums;
            color: var(--text-muted);
            flex-shrink: 0;
        }
        .chip__title {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .more {
            border: 0;
            background: transparent;
            color: var(--text-muted);
            font-size: 12px;
            padding: 2px 6px;
            text-align: left;
        }
        .more:hover {
            color: var(--accent);
        }
        @media (max-width: 767px) {
            .weekdays span {
                padding: 8px 0;
                text-align: center;
                font-size: 11px;
            }
            .cell {
                min-height: 58px;
                padding: 4px 2px;
                align-items: center;
            }
            .cell__day {
                flex-direction: column;
                gap: 3px;
                width: 100%;
                height: 100%;
                align-items: center;
            }
            .dots {
                display: flex;
            }
            .chips {
                display: none;
            }
        }
    `,
})
export class MonthCalendarComponent {
    private readonly _i18n = inject(I18nService);

    /** Any day of the month to show. */
    readonly month = input.required<string>();
    readonly selectedDay = input<string | null>(null);
    readonly selectedId = input<string | null>(null);
    readonly reservations = input<ReservationModel[]>([]);

    readonly pickDay = output<string>();
    readonly pick = output<ReservationModel>();

    protected readonly visible = VISIBLE_PER_DAY;
    protected readonly weekdays = computed(() => this._i18n.weekdaysShort());
    protected readonly title = computed(() => this._i18n.formatDate(this.month(), { month: 'long', year: 'numeric' }));

    /** Reservations grouped by day, sorted by start time. */
    private readonly _byDay = computed(() => {
        const map = new Map<string, ReservationModel[]>();
        for (const r of this.reservations()) {
            const list = map.get(r.date);
            if (list) list.push(r);
            else map.set(r.date, [r]);
        }
        for (const list of map.values()) list.sort((a, b) => toMinutes(a.startHour) - toMinutes(b.startHour));
        return map;
    });

    protected readonly weeks = computed<MonthCell[][]>(() => {
        const first = parseDayString(this.month());
        first.setDate(1);
        const monthIndex = first.getMonth();
        const firstDay = `${first.getFullYear()}-${String(monthIndex + 1).padStart(2, '0')}-01`;
        const start = startOfWeek(firstDay);
        const today = todayString();
        const byDay = this._byDay();

        const weeks: MonthCell[][] = [];
        let day = start;
        do {
            const week: MonthCell[] = [];
            for (let i = 0; i < 7; i++) {
                const reservations = byDay.get(day) ?? [];
                week.push({
                    date: day,
                    num: parseDayString(day).getDate(),
                    inMonth: parseDayString(day).getMonth() === monthIndex,
                    isToday: day === today,
                    label: this._i18n.formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' }),
                    reservations,
                    more: Math.max(0, reservations.length - VISIBLE_PER_DAY),
                });
                day = addDays(day, 1);
            }
            weeks.push(week);
        } while (parseDayString(day).getMonth() === monthIndex);
        return weeks;
    });

    protected isPending(r: ReservationModel): boolean {
        return r.status !== ReservationStatus.APPROVED;
    }
}

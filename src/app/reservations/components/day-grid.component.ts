import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output } from '@angular/core';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '../../core/i18n/translate.pipe';
import { halfHourSlots, toMinutes } from '../../core/utils/date.utils';
import { PLACES, PlaceType, ReservationModel, ReservationStatus } from '../models/reservations.model';
import { DAY_END_HOUR, DAY_START_HOUR } from '../services/reservation.service';

export interface SlotPick {
    place: PlaceType;
    start: string;
}

interface Block {
    reservation: ReservationModel;
    top: number;
    height: number;
    left: number;
    width: number;
    pending: boolean;
    time: string;
}

const HOUR_PX = 44;

/** Day schedule: rooms as columns, hours as rows. */
@Component({
    selector: 'app-day-grid',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, TranslateValuePipe],
    templateUrl: './day-grid.component.html',
    styleUrl: './day-grid.component.scss',
})
export class DayGridComponent {
    private readonly _i18n = inject(I18nService);
    private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly day = input.required<string>();
    readonly reservations = input.required<ReservationModel[]>();
    readonly selectedId = input<string | null>(null);
    readonly bookable = input(true);
    readonly pick = output<ReservationModel>();
    readonly pickSlot = output<SlotPick>();

    protected readonly hourPx = HOUR_PX;
    protected readonly bodyHeight = (DAY_END_HOUR - DAY_START_HOUR) * HOUR_PX;
    protected readonly hours = Array.from({ length: DAY_END_HOUR - DAY_START_HOUR }, (_, i) => `${String(DAY_START_HOUR + i).padStart(2, '0')}:00`);
    protected readonly slots = halfHourSlots(DAY_START_HOUR, DAY_END_HOUR);

    protected readonly columns = computed(() =>
        PLACES.map(place => ({
            place,
            blocks: this._layout(this.reservations().filter(r => r.place === place)),
        })),
    );

    private _scrolledDay: string | null = null;

    constructor() {
        // When the day changes, scroll to the first reservation (or 08:00) instead of starting at 06:00.
        afterRenderEffect(() => {
            const day = this.day();
            const first = this.reservations().reduce((min, r) => Math.min(min, toMinutes(r.startHour)), 8 * 60);
            const key = `${day}:${this.reservations().length > 0}`;
            if (key === this._scrolledDay) return;
            this._scrolledDay = key;
            const top = ((Math.max(first, DAY_START_HOUR * 60) - DAY_START_HOUR * 60) / 60) * HOUR_PX - HOUR_PX / 2;
            this._host.nativeElement.scrollTo({ top: Math.max(top, 0) });
        });
    }

    protected slotLabel(place: PlaceType, start: string): string {
        return this._i18n.t('schedule.freeSlot', { place: this._i18n.value('places', place), time: start });
    }

    protected slotTop(slot: string): number {
        return ((toMinutes(slot) - DAY_START_HOUR * 60) / 60) * HOUR_PX;
    }

    /** Positions blocks and splits overlapping ones into side-by-side lanes. */
    private _layout(list: ReservationModel[]): Block[] {
        const sorted = [...list].sort((a, b) => toMinutes(a.startHour) - toMinutes(b.startHour));
        const laneEnds: number[] = [];
        const placed = sorted.map(reservation => {
            const start = Math.max(toMinutes(reservation.startHour), DAY_START_HOUR * 60);
            const end = Math.min(toMinutes(reservation.endHour, true), DAY_END_HOUR * 60);
            let lane = laneEnds.findIndex(laneEnd => laneEnd <= start);
            if (lane === -1) lane = laneEnds.push(end) - 1;
            else laneEnds[lane] = end;
            return { reservation, start, end, lane };
        });
        const lanes = Math.max(laneEnds.length, 1);
        return placed.map(({ reservation, start, end, lane }) => ({
            reservation,
            top: ((start - DAY_START_HOUR * 60) / 60) * HOUR_PX + 2,
            height: Math.max(((end - start) / 60) * HOUR_PX - 4, 20),
            left: (lane / lanes) * 100,
            width: 100 / lanes,
            pending: reservation.status !== ReservationStatus.APPROVED,
            time: `${reservation.startHour}–${reservation.endHour}`,
        }));
    }
}

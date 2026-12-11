import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe, TranslateValuePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ConfirmService } from '@shared/ui/organisms/confirm-dialog/confirm.service';
import { halfHourSlots, toMinutes } from '@shared/utils/date.utils';
import { CurrentUserInterface } from '@features/auth/models/auth.model';
import { PLACES, PlaceType, ReservationModel, ReservationStatus, ReservationType, TYPES } from '../../models/reservations.model';
import { DAY_END_HOUR, DAY_START_HOUR, ReservationService } from '../../services/reservation.service';
import { ReservationsStore } from '../../store/reservations.store';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { StatusBadgeComponent } from '@shared/ui/molecules/status-badge/status-badge.component';
import { TypeLabelComponent } from '@shared/ui/molecules/type-label/type-label.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';

interface EditForm {
    date: string;
    startHour: string;
    endHour: string;
    place: PlaceType;
    comments: string;
}

@Component({
    selector: 'app-reservation-details',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SegmentedComponent, TypeLabelComponent, StatusBadgeComponent, ButtonComponent, FormsModule, TranslatePipe, TranslateValuePipe, IconComponent],
    templateUrl: './reservation-details.component.html',
    styleUrl: './reservation-details.component.scss',
})
export class ReservationDetailsComponent {
    private readonly _service = inject(ReservationService);
    private readonly _store = inject(ReservationsStore);
    private readonly _confirm = inject(ConfirmService);
    private readonly _i18n = inject(I18nService);

    readonly reservation = input.required<ReservationModel>();
    readonly user = input<CurrentUserInterface | null>(null);
    readonly close = output<void>();

    protected readonly types = TYPES;
    protected readonly places = PLACES;
    protected readonly slots = halfHourSlots(DAY_START_HOUR, DAY_END_HOUR);
    protected readonly Status = ReservationStatus;

    protected readonly canManage = computed(() => this._service.canManage(this.reservation(), this.user()));
    protected readonly canModerate = computed(() => this._service.canModerate(this.user()));
    protected readonly isApproved = computed(() => this.reservation().status === ReservationStatus.APPROVED);

    protected readonly editing = linkedSignal({ source: () => this.reservation().id, computation: () => false });
    protected readonly form = signal<EditForm | null>(null);

    protected readonly editError = computed(() => {
        const form = this.form();
        if (!form) return '';
        if (toMinutes(form.endHour, true) <= toMinutes(form.startHour)) return this._i18n.t('booking.pickTime');
        const clash = this._service.overlapping(form.date, form.place, form.startHour, form.endHour, this.reservation().id);
        return clash.length ? this._i18n.t('booking.conflicts', { count: clash.length }) : '';
    });

    protected formatDate(day: string): string {
        return this._i18n.formatDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }

    protected formatStamp(iso: string | undefined): string {
        if (!iso) return '—';
        return new Intl.DateTimeFormat(this._i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    }

    setStatus(status: ReservationStatus): void {
        this._store.update(this.reservation().id, { status });
    }

    setType(type: ReservationType): void {
        if (type !== this.reservation().type) this._store.update(this.reservation().id, { type });
    }

    startEdit(): void {
        const r = this.reservation();
        this.form.set({ date: r.date, startHour: r.startHour, endHour: r.endHour, place: r.place, comments: r.comments ?? '' });
        this.editing.set(true);
    }

    patchForm(patch: Partial<EditForm>): void {
        this.form.update(form => (form ? { ...form, ...patch } : form));
    }

    saveEdit(): void {
        const form = this.form();
        if (!form || this.editError()) return;
        this._store.update(this.reservation().id, form);
        this.editing.set(false);
    }

    async remove(): Promise<void> {
        const confirmed = await this._confirm.ask({
            title: this._i18n.t('details.deleteTitle'),
            message: this._i18n.t('details.deleteBody'),
            confirmLabel: this._i18n.t('common.delete'),
            cancelLabel: this._i18n.t('common.cancel'),
            danger: true,
        });
        if (confirmed) {
            this._store.remove(this.reservation().id);
            this.close.emit();
        }
    }
}

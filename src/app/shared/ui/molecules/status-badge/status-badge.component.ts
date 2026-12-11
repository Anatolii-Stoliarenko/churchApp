import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslateValuePipe } from '@core/i18n/translate.pipe';

/** Molecule: badge with the translated approval status; a missing status means Pending. */
@Component({
    selector: 'app-status-badge',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslateValuePipe],
    template: "{{ status() ?? 'Pending' | tv: 'status' }}",
    host: { '[class]': "status() === 'Approved' ? 'badge badge--approved' : 'badge badge--pending'" },
})
export class StatusBadgeComponent {
    readonly status = input<string | null | undefined>();
}

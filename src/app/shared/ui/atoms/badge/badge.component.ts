import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeTone = 'approved' | 'pending' | 'danger' | 'neutral';

/** Atom: small rounded label. */
@Component({
    selector: 'app-badge',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    host: { '[class]': "'badge badge--' + tone()" },
})
export class BadgeComponent {
    readonly tone = input<BadgeTone>('neutral');
}

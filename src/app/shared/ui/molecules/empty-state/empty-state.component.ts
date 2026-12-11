import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconComponent, IconName } from '../../atoms/icon/icon.component';

/** Molecule: placeholder for an empty list or panel; the text and actions are projected. */
@Component({
    selector: 'app-empty-state',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent],
    template: `
        @if (icon(); as name) {
            <app-icon [name]="name" [size]="32" />
        }
        <ng-content />
    `,
    host: { class: 'empty-state' },
})
export class EmptyStateComponent {
    readonly icon = input<IconName | null>(null);
}

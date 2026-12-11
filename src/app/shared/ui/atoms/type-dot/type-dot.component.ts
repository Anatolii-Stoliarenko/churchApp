import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Atom: colour dot of a reservation type (PL, UA, other). */
@Component({
    selector: 'app-type-dot',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '',
    host: { '[class]': "'type-dot type-dot--' + (type() ?? 'Other')", 'aria-hidden': 'true' },
})
export class TypeDotComponent {
    readonly type = input<string | null | undefined>('Other');
}

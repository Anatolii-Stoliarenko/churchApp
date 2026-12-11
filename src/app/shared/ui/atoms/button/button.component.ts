import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ButtonVariant = 'default' | 'primary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm' | 'icon';

/**
 * Atom: the app's button. Placed on a native `<button>` or `<a>`, so forms, router links and
 * accessibility keep working: `<button appButton variant="primary" size="sm">Save</button>`.
 */
@Component({
    selector: 'button[appButton], a[appButton]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    host: {
        class: 'btn',
        '[class.btn--primary]': "variant() === 'primary'",
        '[class.btn--ghost]': "variant() === 'ghost'",
        '[class.btn--danger]': "variant() === 'danger'",
        '[class.btn--sm]': "size() === 'sm'",
        '[class.btn--icon]': "size() === 'icon'",
        '[class.btn--block]': 'block()',
    },
})
export class ButtonComponent {
    readonly variant = input<ButtonVariant>('default');
    readonly size = input<ButtonSize>('md');
    readonly block = input(false, { transform: (value: boolean | '') => value !== false });
}

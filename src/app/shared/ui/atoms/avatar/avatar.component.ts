import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Atom: round avatar with initials. */
@Component({
    selector: 'app-avatar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '{{ initials() }}',
    host: { class: 'avatar', '[class.avatar--lg]': "size() === 'lg'" },
})
export class AvatarComponent {
    readonly initials = input.required<string>();
    readonly size = input<'md' | 'lg'>('md');
}

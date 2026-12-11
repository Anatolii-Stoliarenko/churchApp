import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Molecule: page title with an optional subtitle and actions.
 * A rich subtitle can be projected with the `subtitle` attribute; other content goes to the right side:
 *
 * <app-page-header [title]="'Rezerwacje'" [subtitle]="count">
 *     <div class="page-head__actions">…</div>
 * </app-page-header>
 */
@Component({
    selector: 'app-page-header',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div>
            <h1>{{ title() }}</h1>
            @if (subtitle()) {
                <p class="page-head__sub">{{ subtitle() }}</p>
            }
            <ng-content select="[subtitle]" />
        </div>
        <ng-content />
    `,
    styles: 'h1::first-letter { text-transform: uppercase; }',
    host: { class: 'page-head' },
})
export class PageHeaderComponent {
    readonly title = input.required<string>();
    readonly subtitle = input('');
}

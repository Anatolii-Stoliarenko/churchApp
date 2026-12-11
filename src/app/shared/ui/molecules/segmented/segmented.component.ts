import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, contentChild, input, output, TemplateRef } from '@angular/core';

/**
 * Molecule: one-of-many switch. Options are plain values; an optional template renders each label:
 *
 * <app-segmented [options]="types" [value]="type" (valueChange)="type = $event" [label]="'Type'" full>
 *     <ng-template let-type><app-type-label [type]="type" /></ng-template>
 * </app-segmented>
 */
@Component({
    selector: 'app-segmented',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet],
    template: `
        @for (option of options(); track option) {
            <button type="button" [attr.aria-pressed]="optionValue()(option) === value()" [disabled]="disabled()" (click)="select(option)">
                @if (optionTemplate(); as tpl) {
                    <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: option }" />
                } @else {
                    {{ option }}
                }
            </button>
        }
    `,
    host: {
        class: 'segmented',
        role: 'group',
        '[class.segmented--full]': 'full()',
        '[class.segmented--compact]': 'compact()',
        '[attr.aria-label]': 'label() || null',
    },
})
export class SegmentedComponent<T> {
    readonly options = input.required<readonly T[]>();
    /** The selected value; compared with `optionValue(option)`. */
    readonly value = input<unknown>(null);
    /** Value of an option when options are objects (e.g. `o => o.id`). */
    readonly optionValue = input<(option: T) => unknown>(option => option);
    readonly label = input('');
    readonly disabled = input(false);
    /** Stretch over the whole width, options of equal size. */
    readonly full = input(false, { transform: (value: boolean | '') => value !== false });
    /** Tighter options, for narrow panels. */
    readonly compact = input(false, { transform: (value: boolean | '') => value !== false });
    readonly valueChange = output<T>();

    protected readonly optionTemplate = contentChild(TemplateRef);

    protected select(option: T): void {
        if (this.optionValue()(option) !== this.value()) this.valueChange.emit(option);
    }
}

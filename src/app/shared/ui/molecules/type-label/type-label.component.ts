import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslateValuePipe } from '@core/i18n/translate.pipe';
import { TypeDotComponent } from '../../atoms/type-dot/type-dot.component';

/** Molecule: type dot and the translated type name. */
@Component({
    selector: 'app-type-label',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TypeDotComponent, TranslateValuePipe],
    template: "<app-type-dot [type]=\"type()\" />{{ type() ?? 'Other' | tv: 'types' }}",
    styles: ':host { display: inline-flex; align-items: center; gap: 8px; }',
})
export class TypeLabelComponent {
    readonly type = input<string | null | undefined>('Other');
}

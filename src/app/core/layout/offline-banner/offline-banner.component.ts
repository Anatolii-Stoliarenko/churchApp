import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslatePipe } from '../../i18n/translate.pipe';
import { PwaService } from '../../pwa/pwa.service';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';

/** Bar shown without a connection: the app keeps working on the last downloaded data. */
@Component({
    selector: 'app-offline-banner',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, IconComponent],
    template: `
        @if (!pwa.online()) {
            <div class="offline" role="status">
                <app-icon name="cloudOff" [size]="16" />
                <span>{{ 'pwa.offline' | t }}</span>
            </div>
        }
    `,
    styles: `
        .offline {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 8px 16px;
            background: var(--warning-soft);
            color: var(--warning);
            font-size: 13px;
            font-weight: 500;
            text-align: center;
        }
    `,
})
export class OfflineBannerComponent {
    protected readonly pwa = inject(PwaService);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslatePipe } from '../../i18n/translate.pipe';
import { PwaService } from '../../pwa/pwa.service';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';

/** Bar under the header: no connection (the app keeps working on the last data) or a slow one. */
@Component({
    selector: 'app-connection-banner',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, IconComponent],
    template: `
        @if (!pwa.online()) {
            <div class="bar bar--offline" role="status">
                <app-icon name="cloudOff" [size]="16" />
                <span>{{ 'pwa.offline' | t }}</span>
            </div>
        } @else if (pwa.slow()) {
            <div class="bar bar--slow" role="status">
                <app-icon name="wifiLow" [size]="16" />
                <span>{{ 'pwa.slow' | t }}</span>
            </div>
        }
    `,
    styles: `
        .bar {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 8px max(16px, var(--safe-right)) 8px max(16px, var(--safe-left));
            font-size: 13px;
            font-weight: 500;
            text-align: center;
        }

        .bar--offline {
            background: var(--danger-soft);
            color: var(--danger);
        }

        .bar--slow {
            background: var(--warning-soft);
            color: var(--warning);
        }
    `,
})
export class ConnectionBannerComponent {
    protected readonly pwa = inject(PwaService);
}

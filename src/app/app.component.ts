import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ThemeService } from '@core/theme/theme.service';
import { HeaderComponent } from '@core/layout/header/header.component';
import { ToastHostComponent } from '@core/layout/toast-host/toast-host.component';
import { ConfirmDialogComponent } from '@shared/ui/organisms/confirm-dialog/confirm-dialog.component';
import { ConnectionBannerComponent } from '@core/layout/connection-banner/connection-banner.component';
import { UpdatePromptComponent } from '@core/layout/update-prompt/update-prompt.component';
import { PwaService } from '@core/pwa/pwa.service';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, HeaderComponent, ConnectionBannerComponent, ToastHostComponent, UpdatePromptComponent, ConfirmDialogComponent],
    template: `
        <app-header />
        <app-connection-banner />
        <main id="content">
            <router-outlet />
        </main>
        <app-toast-host />
        <app-update-prompt />
        <app-confirm-dialog />
    `,
})
export class AppComponent {
    constructor() {
        // Applies the stored theme before the first paint of any page.
        inject(ThemeService);
        inject(PwaService);
    }
}

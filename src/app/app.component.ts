import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';

import { AuthService } from '@features/auth/services/auth.service';
import { ThemeService } from '@core/theme/theme.service';
import { HeaderComponent } from '@core/layout/header/header.component';
import { ToastHostComponent } from '@core/layout/toast-host/toast-host.component';
import { ConfirmDialogComponent } from '@shared/ui/organisms/confirm-dialog/confirm-dialog.component';
import { OfflineBannerComponent } from '@core/layout/offline-banner/offline-banner.component';
import { PwaService } from '@core/pwa/pwa.service';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, HeaderComponent, OfflineBannerComponent, ToastHostComponent, ConfirmDialogComponent],
    template: `
        <app-header />
        <app-offline-banner />
        <main id="content">
            <router-outlet />
        </main>
        <app-toast-host />
        <app-confirm-dialog />
    `,
})
export class AppComponent implements OnInit {
    private readonly _auth = inject(AuthService);
    private readonly _store = inject(Store);

    constructor() {
        // Applies the stored theme before the first paint of any page.
        inject(ThemeService);
        inject(PwaService);
    }

    ngOnInit(): void {
        this._auth.restoreUser();
    }
}

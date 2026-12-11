import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';

import { AuthService } from './auth/services/auth.service';
import { ThemeService } from './core/theme/theme.service';
import { HeaderComponent } from './core/layout/header.component';
import { ToastHostComponent } from './core/layout/toast-host.component';
import { ConfirmDialogComponent } from './core/ui/confirm-dialog.component';
import * as ReservationActions from './reservations/store/reservations.actions';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, HeaderComponent, ToastHostComponent, ConfirmDialogComponent],
    template: `
        <app-header />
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
    }

    ngOnInit(): void {
        this._auth.restoreUser();
        this._store.dispatch(ReservationActions.getReservations());
    }
}

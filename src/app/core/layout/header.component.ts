import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';

import { currentUserSelector } from '../../auth/store/auth.selectors';
import { AuthService } from '../../auth/services/auth.service';
import { UserRole } from '../../auth/models/auth.model';
import { TranslatePipe, TranslateValuePipe } from '../i18n/translate.pipe';
import { IconComponent } from '../ui/icon.component';
import { SettingsMenuComponent } from './settings-menu.component';
import { initials } from '../utils/text.utils';

@Component({
    selector: 'app-header',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, RouterLinkActive, TranslatePipe, TranslateValuePipe, IconComponent, SettingsMenuComponent],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
})
export class HeaderComponent {
    private readonly _auth = inject(AuthService);
    protected readonly user = inject(Store).selectSignal(currentUserSelector);
    protected readonly isAdmin = computed(() => this.user()?.role === UserRole.ADMIN);
    protected readonly initials = computed(() => initials(this.user()?.name ?? this.user()?.email ?? ''));

    logout(): void {
        this._auth.logout();
    }
}

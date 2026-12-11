import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthStore } from '@features/auth/store/auth.store';
import { UserRole } from '@features/auth/models/auth.model';
import { TranslatePipe, TranslateValuePipe } from '../../i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { SettingsMenuComponent } from '../settings-menu/settings-menu.component';
import { initials } from '@shared/utils/text.utils';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { AvatarComponent } from '@shared/ui/atoms/avatar/avatar.component';

@Component({
    selector: 'app-header',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AvatarComponent, ButtonComponent, RouterLink, RouterLinkActive, TranslatePipe, TranslateValuePipe, IconComponent, SettingsMenuComponent],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
})
export class HeaderComponent {
    private readonly _auth = inject(AuthStore);
    protected readonly user = this._auth.user;
    protected readonly isAdmin = computed(() => this.user()?.role === UserRole.ADMIN);
    protected readonly initials = computed(() => initials(this.user()?.name ?? this.user()?.email ?? ''));

    logout(): void {
        this._auth.logout();
    }
}

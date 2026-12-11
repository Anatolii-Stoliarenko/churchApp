import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { AuthMode } from '../../models/auth.model';
import { AuthStore } from '../../store/auth.store';
import { environment } from '../../../../../environments/environment';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';

/** Login and registration share one page; the route's `data.mode` picks the form. */
@Component({
    selector: 'app-auth-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, FormsModule, RouterLink, TranslatePipe, IconComponent],
    templateUrl: './auth.page.html',
    styleUrl: './auth.page.scss',
})
export class AuthPage {
    private readonly _auth = inject(AuthStore);

    readonly mode = input<AuthMode>('login');
    readonly returnUrl = input<string | undefined>();

    protected readonly loading = this._auth.loading;
    protected readonly isRegister = computed(() => this.mode() === 'register');
    protected readonly mock = environment.useMocks;
    protected readonly showPassword = signal(false);

    protected readonly model = { name: '', email: '', password: '' };

    submit(form: NgForm): void {
        if (form.invalid) {
            form.control.markAllAsTouched();
            return;
        }
        const email = this.model.email.trim().toLowerCase();
        if (this.isRegister()) {
            this._auth.register({ name: this.model.name.trim(), email, password: this.model.password });
        } else {
            this._auth.login({ email, password: this.model.password });
        }
    }
}

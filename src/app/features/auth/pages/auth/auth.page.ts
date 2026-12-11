import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';

import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { AuthMode } from '../../models/auth.model';
import { selectAuthLoading } from '../../store/auth.selectors';
import * as AuthActions from '../../store/auth.actions';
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
    private readonly _store = inject(Store);

    readonly mode = input<AuthMode>('login');
    readonly returnUrl = input<string | undefined>();

    protected readonly loading = this._store.selectSignal(selectAuthLoading);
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
            this._store.dispatch(AuthActions.register({ payload: { name: this.model.name.trim(), email, password: this.model.password } }));
        } else {
            this._store.dispatch(AuthActions.login({ payload: { email, password: this.model.password } }));
        }
    }
}

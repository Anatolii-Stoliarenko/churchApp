import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import { ToastService } from '@core/services/toast.service';
import { I18nService } from '@core/i18n/i18n.service';
import { errorMessage } from '@shared/utils/error.utils';
import { AuthService } from '../services/auth.service';
import { CurrentUserInterface, LoginInterface, RegisterInterface, UserRole } from '../models/auth.model';

interface AuthState {
    user: CurrentUserInterface | null;
    token: string | null;
    /** A login or registration request is in flight. */
    loading: boolean;
}

/** Why the session ended without a logout: the API rejected the token, or the account was blocked. */
export type SessionEnd = 'expired' | 'blocked';

/**
 * The logged-in user. The session lives in session storage, so it is restored here
 * when the store is created (first injection) and survives a page reload.
 */
export const AuthStore = signalStore(
    { providedIn: 'root' },
    withState<AuthState>(() => {
        const auth = inject(AuthService);
        const user = auth.getCurrentUser();
        const token = auth.getToken();
        return user && token ? { user, token, loading: false } : { user: null, token: null, loading: false };
    }),
    withComputed(({ user }) => ({
        isStaff: computed(() => user()?.role === UserRole.ADMIN || user()?.role === UserRole.MODERATOR),
    })),
    withMethods((store, auth = inject(AuthService), router = inject(Router), toast = inject(ToastService), i18n = inject(I18nService)) => {
        const endSession = () => {
            auth.clearSession();
            patchState(store, { user: null, token: null });
        };

        return {
            login(payload: LoginInterface): void {
                patchState(store, { loading: true });
                auth.login(payload).subscribe({
                    next: ({ user, token }) => {
                        auth.saveSession(user, token);
                        patchState(store, { user, token, loading: false });
                        const returnUrl = router.routerState.snapshot.root.queryParamMap.get('returnUrl');
                        router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : '/schedule');
                        toast.success(i18n.t('toast.loggedIn', { name: user.name }));
                    },
                    error: (error: unknown) => {
                        patchState(store, { loading: false });
                        const blocked = error instanceof HttpErrorResponse && error.status === 403;
                        toast.error(i18n.t(blocked ? 'toast.blocked' : errorMessage(error) ? 'toast.loginFailed' : 'toast.error'));
                    },
                });
            },

            register(payload: RegisterInterface): void {
                patchState(store, { loading: true });
                auth.register(payload).subscribe({
                    next: () => {
                        patchState(store, { loading: false });
                        router.navigate(['/login']);
                        toast.success(i18n.t('toast.registered'));
                    },
                    error: (error: unknown) => {
                        patchState(store, { loading: false });
                        const detail = errorMessage(error);
                        toast.error(detail ? `${i18n.t('toast.registerFailed')}: ${detail}` : i18n.t('toast.registerFailed'));
                    },
                });
            },

            logout(): void {
                endSession();
                router.navigate(['/login']);
                toast.info(i18n.t('toast.loggedOut'));
            },

            /** The API rejected the token: clear the session and ask to log in again, then come back. */
            sessionEnded(reason: SessionEnd): void {
                if (!store.user()) return;
                endSession();
                const returnUrl = router.url.startsWith('/login') ? undefined : router.url;
                router.navigate(['/login'], { queryParams: returnUrl ? { returnUrl } : {} });
                toast.error(i18n.t(reason === 'blocked' ? 'toast.blocked' : 'toast.sessionExpired'));
            },
        };
    }),
);

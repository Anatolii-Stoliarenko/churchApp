import { inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { StorageService } from '../../core/services/storage.service';
import { SESSION_KEYS } from '../../core/config/storage-keys';
import { ApiResponse } from '../../reservations/models/reservations.model';
import { CurrentUserInterface, LoginInterface, LoginResponse, RegisterInterface } from '../models/auth.model';
import * as AuthActions from '../store/auth.actions';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly _api = inject(ApiService);
    private readonly _store = inject(Store);
    private readonly _storage = inject(StorageService);

    getCurrentUser(): CurrentUserInterface | null {
        return this._storage.get<CurrentUserInterface>(SESSION_KEYS.CURRENT_USER, 'session');
    }

    getToken(): string | null {
        return this._storage.get<string>(SESSION_KEYS.AUTH_TOKEN, 'session');
    }

    saveSession(user: CurrentUserInterface, token: string): void {
        this._storage.set(SESSION_KEYS.CURRENT_USER, user, 'session');
        this._storage.set(SESSION_KEYS.AUTH_TOKEN, token, 'session');
    }

    clearSession(): void {
        this._storage.remove(SESSION_KEYS.CURRENT_USER, 'session');
        this._storage.remove(SESSION_KEYS.AUTH_TOKEN, 'session');
    }

    /** Restores the login after a page reload (session storage, same keys as before). */
    restoreUser(): void {
        const user = this.getCurrentUser();
        const token = this.getToken();
        if (user && token) {
            this._store.dispatch(AuthActions.loginSuccess({ user, token, message: '' }));
        }
    }

    logout(): void {
        this._store.dispatch(AuthActions.logout({ message: this.getCurrentUser()?.name ?? '' }));
    }

    register(user: RegisterInterface): Observable<ApiResponse> {
        return this._api.post<ApiResponse>('register', user);
    }

    login(payload: LoginInterface): Observable<LoginResponse> {
        return this._api.post<LoginResponse>('login', payload);
    }
}

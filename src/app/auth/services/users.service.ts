import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { UpdateUserPayload, UserAccount, UsersResponse } from '../models/auth.model';

/** Accounts for the admin page (GET/PATCH /users). Kept outside the store – only one page uses it. */
@Injectable({ providedIn: 'root' })
export class UsersService {
    private readonly _api = inject(ApiService);

    readonly users = signal<UserAccount[]>([]);
    readonly loading = signal(false);
    /** False when the API has no /users endpoint (older backend) – the page then derives people from reservations. */
    readonly supported = signal(true);

    load(): void {
        this.loading.set(true);
        this._api.get<UsersResponse>('users').subscribe({
            next: response => {
                this.users.set(response.users ?? []);
                this.supported.set(true);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                if (error instanceof HttpErrorResponse && error.status === 404) this.supported.set(false);
                this.loading.set(false);
            },
        });
    }

    update(id: string, payload: UpdateUserPayload): Observable<{ user: UserAccount; message: string }> {
        return this._api
            .patch<{ user: UserAccount; message: string }>(`users/${id}`, payload)
            .pipe(tap(response => this.users.update(list => list.map(u => (u.id === id ? response.user : u)))));
    }
}

import { HttpErrorResponse, HttpEvent, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { delay, dematerialize, materialize, Observable, of, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../config/storage-keys';
import { StorageService } from '../services/storage.service';
import { createSeedDb, MOCK_DB_VERSION, MockDb } from './mock-db';
import { CreateReservationModel, FetchedReservationModel, updateReservationInterface } from '../../reservations/models/reservations.model';
import { LoginInterface, RegisterInterface, UserRole } from '../../auth/models/auth.model';

const LATENCY_MS = 350;

/**
 * Answers the same endpoints as reservation-api (login, register, reservations CRUD) from localStorage.
 * Enabled only when `environment.useMocks` is true (`npm run start:mock`).
 */
export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
    if (!environment.useMocks || !req.url.startsWith(environment.apiUrl)) {
        return next(req);
    }
    const storage = inject(StorageService);
    const path = req.url.slice(environment.apiUrl.length).replace(/^\/+/, '');
    const db = loadDb(storage);
    const save = () => storage.set(STORAGE_KEYS.MOCK_DB, db);

    const result = route(req, path, db, save);
    // materialize/dematerialize keeps the delay for errors too
    return result.pipe(materialize(), delay(LATENCY_MS), dematerialize());
};

function route(req: HttpRequest<unknown>, path: string, db: MockDb, save: () => void): Observable<HttpEvent<unknown>> {
    const [resource, id] = path.split('/');

    if (resource === 'login' && req.method === 'POST') {
        const { email, password } = req.body as LoginInterface;
        const user = db.users.find(u => u.email.toLowerCase() === email?.toLowerCase() && u.password === password);
        if (!user) return fail(400, 'Invalid email or password');
        const { password: _password, ...publicUser } = user;
        return ok({ token: `mock-token-${user.id}`, user: publicUser, message: 'Login successful' });
    }

    if (resource === 'register' && req.method === 'POST') {
        const body = req.body as RegisterInterface;
        if (db.users.some(u => u.email.toLowerCase() === body.email?.toLowerCase())) return fail(400, 'User already exists');
        db.users.push({ id: `u-${Date.now()}`, name: body.name, email: body.email, password: body.password, role: UserRole.USER });
        save();
        return ok({ message: 'User registered successfully' }, 201);
    }

    if (resource === 'reservations') {
        switch (req.method) {
            case 'GET':
                return ok({ reservations: db.reservations, message: 'Successfully downloaded reservations' });
            case 'POST': {
                const body = req.body as CreateReservationModel;
                const now = new Date().toISOString();
                const reservation: FetchedReservationModel = {
                    ...body,
                    id: `r-${Date.now()}-${Math.round(Math.random() * 1000)}`,
                    user: { id: body.user.id ?? '', name: body.user.name ?? '', email: body.user.email, role: body.user.role ?? UserRole.USER },
                    createdAt: now,
                    updatedAt: now,
                };
                db.reservations.push(reservation);
                save();
                return ok({ message: 'Reservation created' }, 201);
            }
            case 'PATCH': {
                const index = db.reservations.findIndex(r => r.id === id);
                if (index === -1) return fail(404, 'Reservation not found');
                const patch = req.body as updateReservationInterface;
                db.reservations[index] = {
                    ...db.reservations[index],
                    ...patch,
                    id: db.reservations[index].id,
                    updatedAt: new Date().toISOString(),
                } as FetchedReservationModel;
                save();
                return ok({ message: 'Reservation updated' });
            }
            case 'DELETE': {
                const before = db.reservations.length;
                db.reservations = db.reservations.filter(r => r.id !== id);
                if (db.reservations.length === before) return fail(404, 'Reservation not found');
                save();
                return ok({ message: 'Reservation deleted' });
            }
        }
    }

    return fail(404, `Mock: no handler for ${req.method} /${path}`);
}

function loadDb(storage: StorageService): MockDb {
    const stored = storage.get<MockDb>(STORAGE_KEYS.MOCK_DB);
    if (stored?.version === MOCK_DB_VERSION) return stored;
    const seeded = createSeedDb();
    storage.set(STORAGE_KEYS.MOCK_DB, seeded);
    return seeded;
}

function ok(body: unknown, status = 200): Observable<HttpEvent<unknown>> {
    return of(new HttpResponse({ status, body }));
}

function fail(status: number, message: string): Observable<never> {
    return throwError(() => new HttpErrorResponse({ status, error: { error: message }, statusText: message }));
}

import { HttpErrorResponse, HttpEvent, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { delay, dematerialize, materialize, Observable, of, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../config/storage-keys';
import { StorageService } from '../services/storage.service';
import { rangesOverlap } from '@shared/utils/date.utils';
import { normalize } from '@shared/utils/text.utils';
import { createSeedDb, MOCK_DB_VERSION, MockDb, MockUser } from './mock-db';
import { FetchedReservationModel, PLACES, ReservationStatus, ReservationType, STATUSES } from '@features/reservations/models/reservations.model';
import { LoginInterface, RegisterInterface, UpdateUserPayload, UserAccount, UserRole } from '@features/auth/models/auth.model';

const LATENCY_MS = 350;
const EDITABLE = ['date', 'startHour', 'endHour', 'place', 'type', 'comments'] as const;
const ROLES = [UserRole.ADMIN, UserRole.MODERATOR, UserRole.USER];

/**
 * In-browser copy of reservation-api: same endpoints, rules and error format ({ error }), data in localStorage.
 * Enabled only when `environment.useMocks` is true (`npm run start:mock`).
 */
export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
    if (!environment.useMocks || !req.url.startsWith(environment.apiUrl)) {
        return next(req);
    }
    const storage = inject(StorageService);
    const path = req.url.slice(environment.apiUrl.length).replace(/^\/+/, '').split('?')[0];
    const db = loadDb(storage);
    const save = () => storage.set(STORAGE_KEYS.MOCK_DB, db);

    const result = route(req, path, db, save);
    // materialize/dematerialize keeps the delay for errors too
    return result.pipe(materialize(), delay(LATENCY_MS), dematerialize());
};

function route(req: HttpRequest<unknown>, path: string, db: MockDb, save: () => void): Observable<HttpEvent<unknown>> {
    const [resource, id] = path.split('/');
    const auth = currentUser(req, db);

    if (resource === 'login' && req.method === 'POST') {
        const { email, password } = req.body as LoginInterface;
        const user = db.users.find(u => u.email.toLowerCase() === email?.toLowerCase() && u.password === password);
        if (!user) return fail(400, 'Invalid email or password');
        if (isBlocked(user)) return fail(403, 'Account is blocked');
        return ok({ token: `mock-token-${user.id}`, user: { id: user.id, name: user.name, email: user.email, role: user.role }, message: 'Login successful' });
    }

    if (resource === 'register' && req.method === 'POST') {
        const body = req.body as RegisterInterface;
        if (db.users.some(u => u.email.toLowerCase() === body.email?.toLowerCase())) return fail(400, 'User already exists');
        db.users.push({ id: `u-${Date.now()}`, name: body.name, email: body.email.toLowerCase(), password: body.password, role: UserRole.USER });
        save();
        return ok({ message: `User ${body.name} registered successfully` }, 201);
    }

    if (resource === 'reservations') {
        if (req.method === 'GET') {
            const query = new URL(req.urlWithParams).searchParams;
            const from = query.get('from');
            const to = query.get('to');
            const list = (key: string) => (query.get(key) ?? '').split(',').filter(Boolean);
            const [places, types, statuses] = [list('place'), list('type'), list('status')];
            const mine = query.get('mine') === '1' && auth.user ? auth.user.id : null;
            const text = normalize((query.get('q') ?? '').trim());
            const direction = query.get('order') === 'desc' ? -1 : 1;
            const matching = db.reservations
                .filter(r => (!from || r.date >= from) && (!to || r.date <= to))
                .filter(r => !places.length || places.includes(r.place))
                .filter(r => !types.length || types.includes(r.type ?? 'Other'))
                .filter(r => statuses.length !== 1 || (statuses[0] === 'Approved') === (r.status === 'Approved'))
                .filter(r => !mine || r.user.id === mine)
                .filter(r => !text || normalize([r.comments, r.user.name, r.place, auth.user ? r.user.email : ''].join(' ')).includes(text))
                .sort((a, b) => direction * (a.date.localeCompare(b.date) || a.startHour.localeCompare(b.startHour)))
                .map(r => (auth.user ? r : { ...r, user: { ...r.user, email: '' } }));
            if (!query.has('limit')) return ok({ reservations: matching, message: 'Successfully downloaded reservations' });
            const limit = Math.min(100, Math.max(1, Number(query.get('limit')) || 50));
            const offset = Math.max(0, Number(query.get('offset')) || 0);
            const reservations = matching.slice(offset, offset + limit);
            return ok({
                reservations,
                total: matching.length,
                hasMore: offset + reservations.length < matching.length,
                message: 'Successfully downloaded reservations',
            });
        }
        if (!auth.user) return fail(auth.status, auth.error);
        const user = auth.user;
        const staff = user.role === UserRole.ADMIN || user.role === UserRole.MODERATOR;

        if (req.method === 'POST') {
            const data = { type: ReservationType.OTHER, ...pick(req.body) } as FetchedReservationModel;
            const invalid = validate(data);
            if (invalid) return fail(400, invalid);
            const conflict = findConflict(db, data);
            if (conflict) return fail(409, `Room is already booked ${conflict.startHour}–${conflict.endHour}`);
            const now = new Date().toISOString();
            const reservation: FetchedReservationModel = {
                ...data,
                id: `r-${Date.now()}-${Math.round(Math.random() * 1000)}`,
                user: { id: user.id, name: user.name, email: user.email, role: user.role },
                status: user.role === UserRole.ADMIN ? ReservationStatus.APPROVED : ReservationStatus.PENDING,
                createdAt: now,
                updatedAt: now,
            };
            db.reservations.push(reservation);
            save();
            return ok({ message: 'Reservation added successfully', reservation }, 201);
        }

        const index = db.reservations.findIndex(r => r.id === id);
        if (index === -1) return fail(404, 'Reservation not found');
        const current = db.reservations[index];
        if (!staff && current.user.id !== user.id) return fail(403, 'Insufficient permissions');

        if (req.method === 'PATCH') {
            const body = (req.body ?? {}) as Record<string, unknown>;
            const changes: Partial<FetchedReservationModel> = pick(body);
            if (body['status'] !== undefined) {
                if (!staff) return fail(403, 'Only an administrator or moderator can change the status');
                if (!STATUSES.includes(body['status'] as ReservationStatus)) return fail(400, 'Unknown status');
                changes.status = body['status'] as ReservationStatus;
            }
            const merged = { ...current, ...changes };
            const invalid = validate(merged);
            if (invalid) return fail(400, invalid);
            const moved = (['date', 'startHour', 'endHour', 'place'] as const).some(k => changes[k] !== undefined && changes[k] !== current[k]);
            if (moved) {
                const conflict = findConflict(db, merged, current.id);
                if (conflict) return fail(409, `Room is already booked ${conflict.startHour}–${conflict.endHour}`);
                if (!staff && changes.status === undefined) merged.status = ReservationStatus.PENDING;
            }
            db.reservations[index] = { ...merged, updatedAt: new Date().toISOString() };
            save();
            return ok({ message: 'Reservation updated successfully', reservation: db.reservations[index] });
        }

        if (req.method === 'DELETE') {
            db.reservations.splice(index, 1);
            save();
            return ok({ message: `Reservation id: ${id} deleted successfully` });
        }
    }

    if (resource === 'users') {
        if (!auth.user) return fail(auth.status, auth.error);
        if (auth.user.role !== UserRole.ADMIN) return fail(403, 'Insufficient permissions');

        if (req.method === 'GET' && !id) {
            const users = [...db.users].sort((a, b) => a.name.localeCompare(b.name)).map(toAccount);
            return ok({ users, message: 'Successfully downloaded users' });
        }
        if (req.method === 'PATCH') {
            const target = db.users.find(u => u.id === id);
            if (!target) return fail(404, 'User not found');
            const { role, blockDays } = (req.body ?? {}) as UpdateUserPayload;
            const self = target.id === auth.user.id;
            if (role !== undefined) {
                if (!ROLES.includes(role)) return fail(400, 'Unknown role');
                if (self && role !== UserRole.ADMIN) return fail(400, 'You cannot remove your own administrator role');
                target.role = role;
            }
            if (blockDays !== undefined) {
                if (!Number.isInteger(blockDays) || blockDays < 0 || blockDays > 365) return fail(400, 'blockDays must be 0–365');
                if (self && blockDays > 0) return fail(400, 'You cannot block yourself');
                target.lockUntil = blockDays > 0 ? new Date(Date.now() + blockDays * 86_400_000).toISOString() : null;
            }
            save();
            return ok({ message: 'User updated successfully', user: toAccount(target) });
        }
    }

    return fail(404, 'Not found');
}

function currentUser(req: HttpRequest<unknown>, db: MockDb): { user?: MockUser; status: number; error: string } {
    const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
    if (!token) return { status: 401, error: 'Access denied. No token provided.' };
    const user = db.users.find(u => `mock-token-${u.id}` === token);
    if (!user) return { status: 401, error: 'Invalid or expired token' };
    if (isBlocked(user)) return { status: 403, error: 'Account is blocked' };
    return { user, status: 200, error: '' };
}

function isBlocked(user: MockUser): boolean {
    return !!user.lockUntil && new Date(user.lockUntil) > new Date();
}

function toAccount(user: MockUser): UserAccount {
    return { id: user.id, name: user.name, email: user.email, role: user.role, status: 'active', lockUntil: user.lockUntil ?? null };
}

function pick(body: unknown): Partial<FetchedReservationModel> {
    const source = (body ?? {}) as Record<string, unknown>;
    return Object.fromEntries(EDITABLE.filter(key => source[key] !== undefined).map(key => [key, source[key]]));
}

function validate(r: Partial<FetchedReservationModel>): string | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '')) return 'Invalid date (expected yyyy-MM-dd)';
    if (!/^\d{2}:(00|30)$/.test(r.startHour ?? '') || !/^\d{2}:(00|30)$/.test(r.endHour ?? '')) return 'Invalid time (expected HH:00 or HH:30)';
    if (!rangesOverlap(r.startHour!, r.endHour!, r.startHour!, r.endHour!)) return 'End time must be after start time';
    if (!PLACES.includes(r.place!)) return 'Unknown place';
    return null;
}

function findConflict(db: MockDb, r: FetchedReservationModel, ignoreId?: string): FetchedReservationModel | undefined {
    return db.reservations.find(
        o => o.id !== ignoreId && o.date === r.date && o.place === r.place && rangesOverlap(o.startHour, o.endHour, r.startHour, r.endHour),
    );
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

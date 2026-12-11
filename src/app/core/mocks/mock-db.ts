import { UserRole } from '@features/auth/models/auth.model';
import { FetchedReservationModel, PlaceType, ReservationStatus, ReservationType } from '@features/reservations/models/reservations.model';
import { addDays, todayString } from '@shared/utils/date.utils';

export interface MockUser {
    id: string;
    name: string;
    email: string;
    password: string;
    role: UserRole;
    lockUntil?: string | null;
}

export interface MockDb {
    version: number;
    users: MockUser[];
    reservations: FetchedReservationModel[];
}

export const MOCK_DB_VERSION = 2;

/**
 * Test accounts for the `mock` configuration only (see README → "Dane testowe").
 * They never reach the real backend.
 */
export const MOCK_PASSWORD = 'test1234';

const USERS: MockUser[] = [
    { id: 'u-admin', name: 'Anna Nowak', email: 'admin@test.local', password: MOCK_PASSWORD, role: UserRole.ADMIN },
    { id: 'u-mod', name: 'Olena Kovalenko', email: 'moderator@test.local', password: MOCK_PASSWORD, role: UserRole.MODERATOR },
    { id: 'u-user', name: 'Maria Zielińska', email: 'user@test.local', password: MOCK_PASSWORD, role: UserRole.USER },
    { id: 'u-4', name: 'Tomasz Lis', email: 'tomasz.lis@test.local', password: MOCK_PASSWORD, role: UserRole.USER },
    { id: 'u-5', name: 'Iryna Bondar', email: 'iryna.bondar@test.local', password: MOCK_PASSWORD, role: UserRole.USER },
    { id: 'u-6', name: 'Piotr Wiśniewski', email: 'piotr.w@test.local', password: MOCK_PASSWORD, role: UserRole.USER },
];

type Seed = [dayOffset: number, start: string, end: string, place: PlaceType, type: ReservationType, userIndex: number, approved: boolean, comment: string];

const { BALKON, DUZA_KAPLICA, MALA_KAPLICA, KACHETYCZNE, HARCOWKA } = PlaceType;
const { PL, UA, OTHER } = ReservationType;

/** Day offsets relative to today, so the data always looks current. */
const SEEDS: Seed[] = [
    [-6, '18:00', '20:00', DUZA_KAPLICA, PL, 2, true, 'Próba chóru parafialnego'],
    [-4, '17:00', '18:30', KACHETYCZNE, UA, 4, true, 'Lekcja polskiego dla dzieci'],
    [-2, '10:00', '12:00', HARCOWKA, OTHER, 5, true, 'Zbiórka drużyny'],
    [-1, '19:00', '21:00', BALKON, UA, 1, true, 'Spotkanie wspólnoty'],
    [0, '08:00', '09:30', MALA_KAPLICA, PL, 0, true, 'Adoracja – grupa modlitewna'],
    [0, '10:00', '12:00', KACHETYCZNE, UA, 1, false, 'Lekcja polskiego dla dzieci'],
    [0, '16:00', '17:30', HARCOWKA, OTHER, 5, true, 'Zbiórka drużyny'],
    [0, '18:00', '20:00', DUZA_KAPLICA, PL, 2, false, 'Próba chóru parafialnego'],
    [0, '19:00', '21:00', BALKON, UA, 4, true, 'Spotkanie wspólnoty'],
    [1, '09:00', '10:30', DUZA_KAPLICA, PL, 3, true, 'Spotkanie ministrantów'],
    [1, '17:00', '18:00', MALA_KAPLICA, UA, 1, true, 'Modlitwa po ukraińsku'],
    [2, '15:00', '17:00', DUZA_KAPLICA, PL, 2, true, 'Koncert kolęd – próba'],
    [2, '17:30', '19:00', BALKON, OTHER, 3, false, 'Spotkanie rodziców'],
    [3, '18:30', '20:00', KACHETYCZNE, PL, 0, true, 'Krąg biblijny'],
    [4, '17:00', '18:00', MALA_KAPLICA, PL, 3, true, 'Przygotowanie do bierzmowania'],
    [5, '10:00', '12:00', DUZA_KAPLICA, PL, 0, true, 'Dekorowanie kościoła'],
    [5, '16:00', '18:00', HARCOWKA, OTHER, 5, false, 'Jasełka – próba generalna'],
    [6, '14:00', '16:00', BALKON, PL, 0, true, 'Opłatek parafialny'],
    [7, '18:00', '20:00', DUZA_KAPLICA, PL, 2, true, 'Próba chóru parafialnego'],
    [8, '17:00', '18:30', KACHETYCZNE, UA, 4, false, 'Lekcja polskiego dla dzieci'],
    [10, '19:00', '21:00', BALKON, UA, 1, true, 'Spotkanie wspólnoty'],
    [12, '09:00', '11:00', MALA_KAPLICA, OTHER, 5, true, 'Spotkanie harcerskiej rady'],
    [14, '18:00', '20:00', DUZA_KAPLICA, PL, 2, false, 'Próba chóru parafialnego'],
    [17, '16:00', '17:30', HARCOWKA, OTHER, 5, true, 'Zbiórka drużyny'],
    [21, '18:00', '20:00', DUZA_KAPLICA, PL, 2, false, 'Próba chóru parafialnego'],
];

export function createSeedDb(): MockDb {
    const today = todayString();
    const created = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    const reservations = SEEDS.map(([offset, startHour, endHour, place, type, userIndex, approved, comments], index) => {
        const { password: _password, ...user } = USERS[userIndex];
        return {
            id: `r-${index + 1}`,
            date: addDays(today, offset),
            startHour,
            endHour,
            place,
            type,
            comments,
            status: approved ? ReservationStatus.APPROVED : ReservationStatus.PENDING,
            user,
            createdAt: created,
            updatedAt: created,
        } satisfies FetchedReservationModel;
    });
    return { version: MOCK_DB_VERSION, users: USERS.map(user => ({ ...user })), reservations };
}

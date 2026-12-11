import { UserInterface, UserRole } from '../../auth/models/auth.model';

/** Values as stored by reservation-api – do not rename, the backend compares these strings. */
export enum PlaceType {
    BALKON = 'Balkon',
    DUZA_KAPLICA = 'Duża kaplica',
    MALA_KAPLICA = 'Mała kaplica',
    KACHETYCZNE = 'Katechetyczne',
    HARCOWKA = 'Harcówka',
}

export enum ReservationStatus {
    PENDING = 'Pending',
    APPROVED = 'Approved',
}

export enum ReservationType {
    PL = 'PL',
    UA = 'UA',
    OTHER = 'Other',
}

/** Display order of rooms in the schedule. */
export const PLACES: PlaceType[] = [PlaceType.DUZA_KAPLICA, PlaceType.MALA_KAPLICA, PlaceType.BALKON, PlaceType.KACHETYCZNE, PlaceType.HARCOWKA];
export const TYPES: ReservationType[] = [ReservationType.PL, ReservationType.UA, ReservationType.OTHER];
export const STATUSES: ReservationStatus[] = [ReservationStatus.APPROVED, ReservationStatus.PENDING];

export interface UserModel {
    id: string;
    name: string;
    /** Omitted by the API for guests. */
    email?: string;
    phone?: string;
    contactEmail?: string;
    role: UserRole | string;
}

/** POST /reservations body. */
export interface CreateReservationModel {
    date: string;
    startHour: string;
    endHour: string;
    place: PlaceType;
    user: UserInterface;
    comments?: string;
    status?: ReservationStatus;
    type?: ReservationType;
}

/** Reservation as returned by GET /reservations. */
export interface FetchedReservationModel {
    id: string;
    date: string;
    startHour: string;
    endHour: string;
    place: PlaceType;
    user: UserModel;
    createdAt: string;
    updatedAt: string;
    comments?: string;
    status?: ReservationStatus;
    type?: ReservationType;
}

export type ReservationModel = FetchedReservationModel;

/** PATCH /reservations/:id body. */
export interface updateReservationInterface {
    id?: string;
    user?: UserModel;
    date?: string;
    startHour?: string;
    endHour?: string;
    place?: PlaceType;
    comments?: string;
    status?: ReservationStatus;
    type?: ReservationType;
}

/** Form value of the booking wizard (one request per room and week is sent to the API). */
export interface BookingRequest {
    date: string;
    startHour: string;
    endHour: string;
    places: PlaceType[];
    type: ReservationType;
    comments: string;
    /** Number of weeks, 1 = once. */
    weeks: number;
}

export interface BookingConflict {
    date: string;
    place: PlaceType;
    startHour: string;
    endHour: string;
}

export interface ResponseReservationModel {
    reservations: FetchedReservationModel[];
    message: string;
    /** Only in paged responses (?limit=). */
    total?: number;
    hasMore?: boolean;
}

/** Query of the paged list (GET /reservations?limit=). */
export interface ReservationListQuery {
    from?: string;
    to?: string;
    order?: 'asc' | 'desc';
    place?: string[];
    type?: string[];
    status?: string[];
    mine?: boolean;
    q?: string;
}

export interface ApiResponse {
    message: string;
}

export interface DayReservations {
    date: string;
    reservations: ReservationModel[];
}

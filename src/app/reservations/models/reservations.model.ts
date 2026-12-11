import { ApiRequest, Schemas } from '../../core/api/api.types';

/** Values come from the API contract; the names are kept for readable code. */
export const PlaceType = {
    BALKON: 'Balkon',
    DUZA_KAPLICA: 'Duża kaplica',
    MALA_KAPLICA: 'Mała kaplica',
    KACHETYCZNE: 'Katechetyczne',
    HARCOWKA: 'Harcówka',
} as const satisfies Record<string, Schemas['Place']>;
export type PlaceType = Schemas['Place'];

export const ReservationStatus = {
    PENDING: 'Pending',
    APPROVED: 'Approved',
} as const satisfies Record<string, Schemas['Status']>;
export type ReservationStatus = Schemas['Status'];

export const ReservationType = {
    PL: 'PL',
    UA: 'UA',
    OTHER: 'Other',
} as const satisfies Record<string, Schemas['ReservationType']>;
export type ReservationType = Schemas['ReservationType'];

/** Display order of rooms in the schedule. */
export const PLACES: PlaceType[] = [PlaceType.DUZA_KAPLICA, PlaceType.MALA_KAPLICA, PlaceType.BALKON, PlaceType.KACHETYCZNE, PlaceType.HARCOWKA];
export const TYPES: ReservationType[] = [ReservationType.PL, ReservationType.UA, ReservationType.OTHER];
export const STATUSES: ReservationStatus[] = [ReservationStatus.APPROVED, ReservationStatus.PENDING];

/** Author copy kept in a reservation; e-mail is omitted for guests. */
export type UserModel = Schemas['Author'];

/** POST /reservations body; author and status come from the token. */
export type CreateReservationModel = ApiRequest<'/reservations', 'post'>;

/** Reservation as returned by the API. */
export type FetchedReservationModel = Schemas['Reservation'];
export type ReservationModel = FetchedReservationModel;

/** PATCH /reservations/:id body. */
export type updateReservationInterface = ApiRequest<'/reservations/{id}', 'patch'>;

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

export type ResponseReservationModel = Schemas['ReservationList'];

/** Query of the paged list (GET /reservations?limit=). */
export interface ReservationListQuery {
    from?: string;
    to?: string;
    order?: 'asc' | 'desc';
    place?: PlaceType[];
    type?: ReservationType[];
    status?: ReservationStatus[];
    mine?: boolean;
    q?: string;
}

export type ApiResponse = Schemas['Message'];

export interface DayReservations {
    date: string;
    reservations: ReservationModel[];
}

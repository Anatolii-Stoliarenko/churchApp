import { AuthState } from '@features/auth/store/auth.state';
import { ReservationState } from '@features/reservations/store/reservation.state';

export interface AppState {
    auth: AuthState;
    reserv: ReservationState;
}

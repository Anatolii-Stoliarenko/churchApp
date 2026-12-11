import { ActionReducerMap } from '@ngrx/store';

import { AppState } from './appState.interface';
import { authReducer } from '@features/auth/store/auth.reducer';
import { AuthEffects } from '@features/auth/store/auth.effects';
import { reservationReducer } from '@features/reservations/store/reservations.reducers';
import { ReservationEffects } from '@features/reservations/store/reservations.effects';

export const reducers: ActionReducerMap<AppState> = {
    auth: authReducer,
    reserv: reservationReducer,
};

export const effects = [AuthEffects, ReservationEffects];

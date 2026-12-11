import { createReducer, on } from '@ngrx/store';

import { AuthState, initialAuthState } from './auth.state';
import * as AuthActions from './auth.actions';

export const authReducer = createReducer<AuthState>(
    initialAuthState,
    on(AuthActions.login, AuthActions.register, state => ({ ...state, loading: true, error: null })),
    on(AuthActions.loginSuccess, (state, { user, token, message }) => ({ ...state, user, token, loading: false, message })),
    on(AuthActions.loginFailure, AuthActions.registerFailure, (state, { error }) => ({ ...state, loading: false, error })),
    on(AuthActions.registerSuccess, (state, { message }) => ({ ...state, loading: false, message })),
    on(AuthActions.logout, AuthActions.sessionExpired, state => ({ ...state, user: null, token: null, error: null })),
);

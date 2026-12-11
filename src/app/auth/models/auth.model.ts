import { ApiBody, ApiRequest, Schemas } from '../../core/api/api.types';

export type AuthMode = 'register' | 'login';

export const UserRole = {
    ADMIN: 'admin',
    MODERATOR: 'moderator',
    USER: 'user',
} as const satisfies Record<string, Schemas['Role']>;
export type UserRole = Schemas['Role'];

export type LoginInterface = ApiRequest<'/login', 'post'>;
export type RegisterInterface = ApiRequest<'/register', 'post'>;

/** Logged-in user kept in the session. */
export type CurrentUserInterface = Schemas['SessionUser'];
export type LoginResponse = Schemas['LoginResponse'];

/** Account as returned by GET /users (admin only). */
export type UserAccount = Schemas['User'];
export type UsersResponse = ApiBody<'/users', 'get', 200>;

/** PATCH /users/:id body: blockDays 0 unblocks. */
export type UpdateUserPayload = ApiRequest<'/users/{id}', 'patch'>;

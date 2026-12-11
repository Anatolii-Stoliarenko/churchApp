export type AuthMode = 'register' | 'login';

export enum UserRole {
    ADMIN = 'admin',
    MODERATOR = 'moderator',
    USER = 'user',
}

export interface UserInterface {
    id?: string;
    email: string;
    name?: string;
    role?: UserRole;
    password?: string;
}

export interface LoginInterface {
    email: string;
    password: string;
}

export interface RegisterInterface {
    name: string;
    email: string;
    password: string;
}

export interface CurrentUserInterface {
    id: string;
    email: string;
    name: string;
    role: UserRole;
}

export interface LoginResponse {
    token: string;
    user: CurrentUserInterface;
    message: string;
}

/** Account as returned by GET /users (admin only). */
export interface UserAccount {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    phone?: string | null;
    contactEmail?: string | null;
    status?: string;
    lockUntil?: string | null;
    lastLogin?: string | null;
    createdAt?: string;
}

export interface UsersResponse {
    users: UserAccount[];
    message: string;
}

/** PATCH /users/:id body: blockDays 0 unblocks. */
export interface UpdateUserPayload {
    role?: UserRole;
    blockDays?: number;
}

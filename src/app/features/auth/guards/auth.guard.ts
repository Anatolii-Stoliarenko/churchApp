import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.model';

/** Requires a logged-in user; otherwise goes to /login and comes back afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
    const auth = inject(AuthService);
    return auth.getCurrentUser() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Admin-only pages. This is a UI convenience – the API must check roles itself (docs/PROGRESS.md, B2). */
export const adminGuard: CanActivateFn = (_route, state) => {
    const user = inject(AuthService).getCurrentUser();
    const router = inject(Router);
    if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    return user.role === UserRole.ADMIN ? true : router.createUrlTree(['/schedule']);
};

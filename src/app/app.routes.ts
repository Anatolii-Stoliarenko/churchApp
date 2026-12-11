import { Routes } from '@angular/router';

import { adminGuard, authGuard } from '@features/auth/guards/auth.guard';

export const routes: Routes = [
    { path: '', pathMatch: 'full', redirectTo: 'schedule' },
    // Old address kept so existing links keep working.
    { path: 'reservation', redirectTo: 'schedule' },
    {
        path: 'schedule',
        title: 'nav.schedule',
        loadComponent: () => import('@features/reservations/pages/schedule/schedule.page').then(m => m.SchedulePage),
    },
    {
        path: 'list',
        title: 'nav.list',
        loadComponent: () => import('@features/reservations/pages/list/list.page').then(m => m.ListPage),
    },
    {
        path: 'book',
        title: 'booking.title',
        canActivate: [authGuard],
        loadComponent: () => import('@features/reservations/pages/booking/booking.page').then(m => m.BookingPage),
    },
    {
        path: 'admin',
        title: 'nav.admin',
        canActivate: [adminGuard],
        loadComponent: () => import('@features/auth/pages/admin/admin.page').then(m => m.AdminPage),
    },
    {
        path: 'login',
        title: 'auth.loginTitle',
        data: { mode: 'login' },
        loadComponent: () => import('@features/auth/pages/auth/auth.page').then(m => m.AuthPage),
    },
    {
        path: 'register',
        title: 'auth.registerTitle',
        data: { mode: 'register' },
        loadComponent: () => import('@features/auth/pages/auth/auth.page').then(m => m.AuthPage),
    },
    {
        path: 'install',
        title: 'pwa.guide',
        loadComponent: () => import('./pages/install/install.page').then(m => m.InstallPage),
    },
    {
        path: '**',
        title: 'notFound.title',
        loadComponent: () => import('./pages/not-found/not-found.page').then(m => m.NotFoundPage),
    },
];

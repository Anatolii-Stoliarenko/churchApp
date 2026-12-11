import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideZonelessChangeDetection } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { effects, reducers } from '@core/store/index';
import { mockBackendInterceptor } from '@core/mocks/mock-backend.interceptor';
import { authInterceptor } from '@features/auth/services/auth.interceptor';
import { I18nTitleStrategy } from '@core/i18n/i18n-title.strategy';

export const appConfig: ApplicationConfig = {
    providers: [
        provideZonelessChangeDetection(),
        provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
        provideHttpClient(withInterceptors([authInterceptor, mockBackendInterceptor])),
        provideStore(reducers),
        provideEffects(effects),
        provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode() }),
        { provide: TitleStrategy, useClass: I18nTitleStrategy },
        // Offline start and installation; only in production builds.
        provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' }),
    ],
};

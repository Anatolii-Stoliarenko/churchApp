import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PwaService, SLOW_MS } from './pwa.service';

/** Measures API answers, so the app can say the connection is slow (also where the browser does not report it). */
export const connectionInterceptor: HttpInterceptorFn = (req, next) => {
    if (!req.url.startsWith(environment.apiUrl)) return next(req);

    const pwa = inject(PwaService);
    const started = performance.now();
    // Still waiting after SLOW_MS: say so already, not only when the answer finally comes.
    const timer = setTimeout(() => pwa.reportLatency(SLOW_MS), SLOW_MS);
    return next(req).pipe(
        finalize(() => {
            clearTimeout(timer);
            pwa.reportLatency(performance.now() - started);
        }),
    );
};

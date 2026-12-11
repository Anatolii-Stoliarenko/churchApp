import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class LoggerService {
    log(message: string, ...params: unknown[]): void {
        if (!environment.production) console.log(`[LOG] ${message}`, ...params);
    }

    warn(message: string, ...params: unknown[]): void {
        if (!environment.production) console.warn(`[WARN] ${message}`, ...params);
    }

    error(message: string, ...params: unknown[]): void {
        console.error(`[ERROR] ${message}`, ...params);
    }
}

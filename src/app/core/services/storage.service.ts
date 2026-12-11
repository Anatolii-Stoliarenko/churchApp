import { inject, Injectable } from '@angular/core';

import { LoggerService } from './logger.service';

type Area = 'local' | 'session';

/** JSON wrapper over localStorage / sessionStorage that never throws. */
@Injectable({ providedIn: 'root' })
export class StorageService {
    private readonly _logger = inject(LoggerService);

    get<T>(key: string, area: Area = 'local'): T | null {
        try {
            const raw = this._area(area)?.getItem(key);
            return raw ? (JSON.parse(raw) as T) : null;
        } catch (error) {
            this._logger.error(`[Storage] read failed: ${key}`, error);
            return null;
        }
    }

    set<T>(key: string, value: T, area: Area = 'local'): void {
        try {
            this._area(area)?.setItem(key, JSON.stringify(value));
        } catch (error) {
            this._logger.error(`[Storage] write failed: ${key}`, error);
        }
    }

    remove(key: string, area: Area = 'local'): void {
        try {
            this._area(area)?.removeItem(key);
        } catch (error) {
            this._logger.error(`[Storage] remove failed: ${key}`, error);
        }
    }

    clear(area: Area): void {
        try {
            this._area(area)?.clear();
        } catch (error) {
            this._logger.error(`[Storage] clear failed: ${area}`, error);
        }
    }

    private _area(area: Area): Storage | undefined {
        return area === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
    }
}

import { inject, Pipe, PipeTransform } from '@angular/core';

import { I18nService } from './i18n.service';

/** `{{ 'nav.schedule' | t }}` – impure so it follows language changes. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
    private readonly _i18n = inject(I18nService);

    transform(key: string, params?: Record<string, string | number>): string {
        return this._i18n.t(key, params);
    }
}

/** `{{ reservation.place | tv: 'places' }}` – translates API values (rooms, types, statuses, roles). */
@Pipe({ name: 'tv', pure: false })
export class TranslateValuePipe implements PipeTransform {
    private readonly _i18n = inject(I18nService);

    transform(value: string | null | undefined, group: 'places' | 'types' | 'status' | 'roles'): string {
        return this._i18n.value(group, value);
    }
}

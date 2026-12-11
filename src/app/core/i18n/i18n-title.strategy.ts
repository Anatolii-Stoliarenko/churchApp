import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { I18nService } from './i18n.service';

/** Route `title` values are translation keys; the tab title follows language changes. */
@Injectable()
export class I18nTitleStrategy extends TitleStrategy {
    private readonly _title = inject(Title);
    private readonly _i18n = inject(I18nService);
    private readonly _key = signal<string | undefined>(undefined);

    constructor() {
        super();
        effect(() => {
            const key = this._key();
            const app = `${this._i18n.t('app.name')} ${this._i18n.t('app.nameAccent')}`;
            this._title.setTitle(key ? `${this._i18n.t(key)} · ${app}` : app);
        });
    }

    override updateTitle(snapshot: RouterStateSnapshot): void {
        this._key.set(this.buildTitle(snapshot));
    }
}

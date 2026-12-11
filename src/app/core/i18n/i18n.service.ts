import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { StorageService } from '../services/storage.service';
import { STORAGE_KEYS } from '../config/storage-keys';
import { parseDayString } from '@shared/utils/date.utils';
import { EN } from './translations.en';
import { PL, Translations } from './translations.pl';

export type Language = 'pl' | 'en';

export const LANGUAGES: { code: Language; label: string }[] = [
    { code: 'pl', label: 'Polski' },
    { code: 'en', label: 'English' },
];

const DICTIONARIES: Record<Language, Translations> = { pl: PL, en: EN };
const LOCALES: Record<Language, string> = { pl: 'pl-PL', en: 'en-GB' };

type Params = Record<string, string | number>;

/** Runtime translations: switching the language re-renders templates without a reload. */
@Injectable({ providedIn: 'root' })
export class I18nService {
    private readonly _storage = inject(StorageService);
    private readonly _document = inject(DOCUMENT);

    readonly lang = signal<Language>(this._initialLanguage());
    readonly locale = computed(() => LOCALES[this.lang()]);
    private readonly _dict = computed(() => DICTIONARIES[this.lang()]);
    private readonly _plurals = computed(() => new Intl.PluralRules(this.locale()));

    constructor() {
        effect(() => {
            const lang = this.lang();
            this._storage.set(STORAGE_KEYS.LANGUAGE, lang);
            this._document.documentElement.lang = lang;
        });
    }

    setLanguage(lang: Language): void {
        this.lang.set(lang);
    }

    /**
     * Translates a dotted key such as `booking.title`; unknown keys fall back to the key itself.
     * A key may hold plural forms ({ one, few, many, other }) chosen by `params.count`.
     */
    t(key: string, params?: Params): string {
        let value = key
            .split('.')
            .reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), this._dict());
        if (value && typeof value === 'object' && 'other' in value) {
            const forms = value as Record<string, string>;
            const count = Number(params?.['count'] ?? 0);
            value = forms[this._plurals().select(count)] ?? forms['other'];
        }
        const text = typeof value === 'string' ? value : key;
        return params ? text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params[name] ?? '')) : text;
    }

    /** Translates a value coming from the API (room, type, status) with a safe fallback. */
    value(group: 'places' | 'types' | 'status' | 'roles', raw: string | null | undefined): string {
        if (!raw) return '';
        const translated = this.t(`${group}.${raw}`);
        return translated === `${group}.${raw}` ? raw : translated;
    }

    weekdaysShort(): string[] {
        return this._dict().weekdays.short.split(',');
    }

    formatDate(date: Date | string, options: Intl.DateTimeFormatOptions): string {
        const value = typeof date === 'string' ? parseDayString(date) : date;
        return new Intl.DateTimeFormat(this.locale(), options).format(value);
    }

    private _initialLanguage(): Language {
        const stored = this._storage.get<Language>(STORAGE_KEYS.LANGUAGE);
        if (stored === 'pl' || stored === 'en') return stored;
        const browser = (globalThis.navigator?.language ?? 'pl').toLowerCase();
        return browser.startsWith('pl') ? 'pl' : browser.startsWith('en') ? 'en' : 'pl';
    }
}

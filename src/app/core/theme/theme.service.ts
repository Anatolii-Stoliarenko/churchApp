import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';

import { STORAGE_KEYS } from '../config/storage-keys';
import { StorageService } from '../services/storage.service';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type AccentId = 'amber' | 'emerald' | 'violet' | 'rose' | 'sky';

interface AccentShades {
    accent: string;
    strong: string;
    contrast: string;
    soft: string;
}

/** Each accent has a shade per theme so text and buttons keep enough contrast. */
export const ACCENTS: Record<AccentId, Record<ResolvedTheme, AccentShades>> = {
    amber: {
        dark: { accent: '#f5b544', strong: '#ffd27a', contrast: '#1a1305', soft: 'rgba(245, 181, 68, 0.14)' },
        light: { accent: '#b45309', strong: '#92400e', contrast: '#ffffff', soft: 'rgba(180, 83, 9, 0.1)' },
    },
    emerald: {
        dark: { accent: '#34d399', strong: '#6ee7b7', contrast: '#052e1f', soft: 'rgba(52, 211, 153, 0.14)' },
        light: { accent: '#047857', strong: '#065f46', contrast: '#ffffff', soft: 'rgba(4, 120, 87, 0.1)' },
    },
    violet: {
        dark: { accent: '#a78bfa', strong: '#c4b5fd', contrast: '#1e1034', soft: 'rgba(167, 139, 250, 0.16)' },
        light: { accent: '#6d28d9', strong: '#5b21b6', contrast: '#ffffff', soft: 'rgba(109, 40, 217, 0.1)' },
    },
    rose: {
        dark: { accent: '#f472b6', strong: '#f9a8d4', contrast: '#3a0a22', soft: 'rgba(244, 114, 182, 0.15)' },
        light: { accent: '#be185d', strong: '#9d174d', contrast: '#ffffff', soft: 'rgba(190, 24, 93, 0.1)' },
    },
    sky: {
        dark: { accent: '#60a5fa', strong: '#93c5fd', contrast: '#0b1a33', soft: 'rgba(96, 165, 250, 0.15)' },
        light: { accent: '#1d4ed8', strong: '#1e40af', contrast: '#ffffff', soft: 'rgba(29, 78, 216, 0.1)' },
    },
};

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

@Injectable({ providedIn: 'root' })
export class ThemeService {
    private readonly _storage = inject(StorageService);
    private readonly _document = inject(DOCUMENT);
    private readonly _media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    private readonly _systemDark = signal(this._media?.matches ?? true);

    readonly mode = signal<ThemeMode>(this._stored<ThemeMode>(STORAGE_KEYS.THEME, ['light', 'dark', 'system'], 'dark'));
    readonly accent = signal<AccentId>(this._stored<AccentId>(STORAGE_KEYS.ACCENT, ACCENT_IDS, 'amber'));
    readonly resolved = computed<ResolvedTheme>(() => {
        const mode = this.mode();
        return mode === 'system' ? (this._systemDark() ? 'dark' : 'light') : mode;
    });

    constructor() {
        const onChange = (event: MediaQueryListEvent) => this._systemDark.set(event.matches);
        this._media?.addEventListener('change', onChange);
        inject(DestroyRef).onDestroy(() => this._media?.removeEventListener('change', onChange));

        effect(() => this._apply(this.resolved(), this.accent()));
        effect(() => {
            this._storage.set(STORAGE_KEYS.THEME, this.mode());
            this._storage.set(STORAGE_KEYS.ACCENT, this.accent());
        });
    }

    setMode(mode: ThemeMode): void {
        this.mode.set(mode);
    }

    setAccent(accent: AccentId): void {
        this.accent.set(accent);
    }

    /** Swatch colour shown in the picker for the current theme. */
    swatch(accent: AccentId): string {
        return ACCENTS[accent][this.resolved()].accent;
    }

    private _apply(theme: ResolvedTheme, accent: AccentId): void {
        const root = this._document.documentElement;
        const shades = ACCENTS[accent][theme];
        root.setAttribute('data-theme', theme);
        root.style.setProperty('--accent', shades.accent);
        root.style.setProperty('--accent-strong', shades.strong);
        root.style.setProperty('--accent-contrast', shades.contrast);
        root.style.setProperty('--accent-soft', shades.soft);
        this._document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1116' : '#f4f5f7');
    }

    private _stored<T extends string>(key: string, allowed: readonly string[], fallback: T): T {
        const value = this._storage.get<string>(key);
        return value && allowed.includes(value) ? (value as T) : fallback;
    }
}

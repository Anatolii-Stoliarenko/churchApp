import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

import { I18nService } from '../i18n/i18n.service';
import { ToastService } from '../services/toast.service';

/** Chrome / Edge / Android event fired when the app may be installed. */
interface InstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Installable app: connection state, the install prompt and updates of the service worker.
 * A new version is applied at the next page change, so nobody loses a half-filled form.
 */
@Injectable({ providedIn: 'root' })
export class PwaService {
    private readonly _updates = inject(SwUpdate);
    private readonly _router = inject(Router);
    private readonly _toast = inject(ToastService);
    private readonly _i18n = inject(I18nService);

    readonly online = signal(navigator.onLine);
    /** True while the browser offers installation (not on iOS: there it is Share → Add to Home Screen). */
    readonly canInstall = signal(false);
    readonly installed = signal(matchMedia('(display-mode: standalone)').matches);

    private _prompt: InstallPromptEvent | null = null;
    private _updateReady = false;

    constructor() {
        const onOnline = () => this.online.set(true);
        const onOffline = () => this.online.set(false);
        const onPrompt = (event: Event) => {
            event.preventDefault();
            this._prompt = event as InstallPromptEvent;
            this.canInstall.set(true);
        };
        const onInstalled = () => {
            this._prompt = null;
            this.canInstall.set(false);
            this.installed.set(true);
        };
        addEventListener('online', onOnline);
        addEventListener('offline', onOffline);
        addEventListener('beforeinstallprompt', onPrompt);
        addEventListener('appinstalled', onInstalled);
        inject(DestroyRef).onDestroy(() => {
            removeEventListener('online', onOnline);
            removeEventListener('offline', onOffline);
            removeEventListener('beforeinstallprompt', onPrompt);
            removeEventListener('appinstalled', onInstalled);
        });

        if (!this._updates.isEnabled) return;
        this._updates.versionUpdates.pipe(filter(event => event.type === 'VERSION_READY')).subscribe(() => {
            this._updateReady = true;
            this._toast.info(this._i18n.t('pwa.updateReady'));
        });
        this._updates.unrecoverable.subscribe(() => location.reload());
        this._router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
            if (this._updateReady) location.reload();
        });
        // An open app checks for a new version every hour.
        setInterval(() => this._updates.checkForUpdate().catch(() => undefined), 60 * 60 * 1000);
    }

    async install(): Promise<void> {
        if (!this._prompt) return;
        await this._prompt.prompt();
        await this._prompt.userChoice;
        this._prompt = null;
        this.canInstall.set(false);
    }

    /** Drops cached API answers (they may hold e-mails of logged-in users), e.g. on logout. */
    async clearDataCache(): Promise<void> {
        if (!('caches' in globalThis)) return;
        for (const name of await caches.keys()) {
            if (name.includes(':data:')) await caches.delete(name);
        }
    }
}

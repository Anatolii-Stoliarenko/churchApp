import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

/** Network Information API (Chrome, Android); Safari and Firefox do not have it. */
interface NetworkInformation extends EventTarget {
    effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
}

/** Chrome / Edge / Android event fired when the app may be installed. */
interface InstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Installable app: connection state (offline, slow), the install prompt and updates of the service worker.
 * A new version is applied only when the user asks for it, so nobody loses a half-filled form.
 */
/** An API answer slower than this marks the connection as slow; one faster than FAST_MS clears it. */
export const SLOW_MS = 4000;
const FAST_MS = 1500;

@Injectable({ providedIn: 'root' })
export class PwaService {
    private readonly _updates = inject(SwUpdate);

    readonly online = signal(navigator.onLine);
    /** The browser reports a 2G-class network, or API answers take long (see connectionInterceptor). */
    readonly slow = computed(() => this.online() && (this._slowNetwork() || this._slowRequests()));
    /** A new version is downloaded and waits for a reload. */
    readonly updateReady = signal(false);
    /** True while the browser offers installation (not on iOS: there it is Share → Add to Home Screen). */
    readonly canInstall = signal(false);
    readonly installed = signal(matchMedia('(display-mode: standalone)').matches);

    private _prompt: InstallPromptEvent | null = null;
    private readonly _connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    private readonly _slowNetwork = signal(this._isSlowNetwork());
    private readonly _slowRequests = signal(false);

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
        const onNetwork = () => this._slowNetwork.set(this._isSlowNetwork());
        this._connection?.addEventListener('change', onNetwork);
        inject(DestroyRef).onDestroy(() => {
            this._connection?.removeEventListener('change', onNetwork);
            removeEventListener('online', onOnline);
            removeEventListener('offline', onOffline);
            removeEventListener('beforeinstallprompt', onPrompt);
            removeEventListener('appinstalled', onInstalled);
        });

        if (!this._updates.isEnabled) return;
        this._updates.versionUpdates.pipe(filter(event => event.type === 'VERSION_READY')).subscribe(() => this.updateReady.set(true));
        this._updates.unrecoverable.subscribe(() => location.reload());
        // A version check when the app comes back to the foreground (an installed app stays open for days).
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') this._check();
        });
        // An open app checks for a new version every hour.
        setInterval(() => this._check(), 60 * 60 * 1000);
    }

    /** Loads the new version now. */
    async applyUpdate(): Promise<void> {
        await this._updates.activateUpdate().catch(() => undefined);
        location.reload();
    }

    /** Called by the HTTP interceptor: an API answer took this long (or is still waiting after that long). */
    reportLatency(ms: number): void {
        if (ms >= SLOW_MS) this._slowRequests.set(true);
        else if (ms < FAST_MS) this._slowRequests.set(false);
    }

    private _check(): void {
        if (this._updates.isEnabled) this._updates.checkForUpdate().catch(() => undefined);
    }

    private _isSlowNetwork(): boolean {
        const type = this._connection?.effectiveType;
        return type === 'slow-2g' || type === '2g';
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

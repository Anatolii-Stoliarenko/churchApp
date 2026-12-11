import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';

import { ACCENT_IDS, AccentId, ThemeMode, ThemeService } from '../../theme/theme.service';
import { I18nService, Language, LANGUAGES } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { IconComponent, IconName } from '@shared/ui/atoms/icon/icon.component';
import { StorageService } from '../../services/storage.service';
import { STORAGE_KEYS } from '../../config/storage-keys';
import { environment } from '../../../../environments/environment';
import { VERSION } from '../../../../environments/version';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { RouterLink } from '@angular/router';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';
import { PwaService } from '../../pwa/pwa.service';

@Component({
    selector: 'app-settings-menu',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, SegmentedComponent, ButtonComponent, TranslatePipe, IconComponent],
    host: {
        '(document:click)': 'onDocumentClick($event)',
        '(document:keydown.escape)': 'open.set(false)',
    },
    templateUrl: './settings-menu.component.html',
    styleUrl: './settings-menu.component.scss',
})
export class SettingsMenuComponent {
    protected readonly theme = inject(ThemeService);
    protected readonly i18n = inject(I18nService);
    protected readonly pwa = inject(PwaService);
    private readonly _host = inject(ElementRef<HTMLElement>);
    private readonly _storage = inject(StorageService);

    protected readonly open = signal(false);
    protected readonly accents = ACCENT_IDS;
    protected readonly languages = LANGUAGES;
    protected readonly version = VERSION.version;
    protected readonly mock = environment.useMocks;
    protected readonly modeId = (mode: { id: ThemeMode }) => mode.id;
    protected readonly languageCode = (language: { code: Language }) => language.code;
    protected readonly modes: { id: ThemeMode; icon: IconName; label: string }[] = [
        { id: 'light', icon: 'sun', label: 'settings.themeLight' },
        { id: 'dark', icon: 'moon', label: 'settings.themeDark' },
        { id: 'system', icon: 'monitor', label: 'settings.themeSystem' },
    ];

    toggle(): void {
        this.open.update(value => !value);
    }

    setMode(mode: ThemeMode): void {
        this.theme.setMode(mode);
    }

    setAccent(accent: AccentId): void {
        this.theme.setAccent(accent);
    }

    setLanguage(lang: Language): void {
        this.i18n.setLanguage(lang);
    }

    resetMockData(): void {
        this._storage.remove(STORAGE_KEYS.MOCK_DB);
        globalThis.location.reload();
    }

    onDocumentClick(event: MouseEvent): void {
        if (this.open() && !this._host.nativeElement.contains(event.target as Node)) {
            this.open.set(false);
        }
    }
}

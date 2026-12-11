import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { TranslatePipe } from '../../i18n/translate.pipe';
import { PwaService } from '../../pwa/pwa.service';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';

/** Window shown when a new version is downloaded: reload now, or later (it then loads at the next start). */
@Component({
    selector: 'app-update-prompt',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, IconComponent, ButtonComponent],
    template: `
        @if (pwa.updateReady() && !later()) {
            <div class="prompt card" role="alertdialog" aria-labelledby="update-title" aria-describedby="update-text">
                <span class="prompt__icon"><app-icon name="download" [size]="20" /></span>
                <div class="prompt__text">
                    <strong id="update-title">{{ 'pwa.updateTitle' | t }}</strong>
                    <span id="update-text">{{ 'pwa.updateText' | t }}</span>
                </div>
                <div class="prompt__actions">
                    <button type="button" appButton size="sm" variant="ghost" (click)="later.set(true)">{{ 'pwa.later' | t }}</button>
                    <button type="button" appButton size="sm" variant="primary" (click)="pwa.applyUpdate()">{{ 'pwa.reload' | t }}</button>
                </div>
            </div>
        }
    `,
    styles: `
        .prompt {
            position: fixed;
            z-index: 70;
            left: 50%;
            bottom: calc(24px + var(--safe-bottom));
            transform: translateX(-50%);
            width: min(440px, calc(100vw - 32px));
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 12px 14px;
            padding: 16px;
            box-shadow: var(--shadow-lg);
            animation: prompt-in 0.2s ease-out;
        }

        .prompt__icon {
            width: 40px;
            height: 40px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            background: var(--accent-soft);
            color: var(--accent);
        }

        .prompt__text {
            display: flex;
            flex-direction: column;
            gap: 2px;
            font-size: 14px;

            span {
                color: var(--text-muted);
                font-size: 13px;
            }
        }

        .prompt__actions {
            grid-column: 1 / -1;
            display: flex;
            justify-content: flex-end;
            gap: 8px;
        }

        @media (max-width: 767px) {
            .prompt {
                bottom: calc(var(--bottom-nav-height) + 12px);
            }
        }

        @keyframes prompt-in {
            from {
                opacity: 0;
                transform: translate(-50%, 12px);
            }
        }
    `,
})
export class UpdatePromptComponent {
    protected readonly pwa = inject(PwaService);
    protected readonly later = signal(false);
}

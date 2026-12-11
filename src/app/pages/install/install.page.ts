import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { TranslatePipe } from '@core/i18n/translate.pipe';
import { PwaService } from '@core/pwa/pwa.service';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';
import { PageHeaderComponent } from '@shared/ui/molecules/page-header/page-header.component';
import { SegmentedComponent } from '@shared/ui/molecules/segmented/segmented.component';

type Platform = 'ios' | 'android' | 'desktop';

const STEPS: Record<Platform, string[]> = {
    ios: ['ios1', 'ios2', 'ios3', 'ios4'],
    android: ['android1', 'android2', 'android3', 'android4'],
    desktop: ['desktop1', 'desktop2', 'desktop3', 'desktop4'],
};

/** The platform of this device, so its instructions open first. */
function detectPlatform(): Platform {
    const agent = navigator.userAgent;
    // iPadOS reports itself as a Mac; touch tells them apart.
    if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(agent)) return 'android';
    return 'desktop';
}

/** How to install the app on each platform (linked from the settings panel). */
@Component({
    selector: 'app-install-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, IconComponent, ButtonComponent, PageHeaderComponent, SegmentedComponent],
    template: `
        <section class="page install">
            <app-page-header [title]="'installGuide.title' | t">
                <p subtitle class="page-head__sub">{{ 'installGuide.subtitle' | t }}</p>
            </app-page-header>

            @if (pwa.installed()) {
                <p class="notice notice--ok"><app-icon name="check" [size]="18" />{{ 'installGuide.installed' | t }}</p>
            } @else if (pwa.canInstall()) {
                <div class="notice">
                    <span>{{ 'installGuide.installNow' | t }}</span>
                    <button type="button" appButton variant="primary" (click)="pwa.install()">
                        <app-icon name="download" [size]="16" />
                        {{ 'pwa.install' | t }}
                    </button>
                </div>
            }

            <app-segmented [options]="platforms" [value]="platform()" (valueChange)="platform.set($event)" [label]="'pwa.guide' | t" full>
                <ng-template let-p>{{ 'installGuide.' + p | t }}</ng-template>
            </app-segmented>

            <article class="card guide">
                <h2>
                    <app-icon [name]="platform() === 'desktop' ? 'monitor' : 'phone'" [size]="20" />
                    {{ 'installGuide.' + platform() + 'Title' | t }}
                </h2>
                <ol>
                    @for (step of steps[platform()]; track step) {
                        <li>{{ 'installGuide.' + step | t }}</li>
                    }
                </ol>
                <p class="muted">{{ 'installGuide.' + platform() + 'Note' | t }}</p>
            </article>

            <ul class="extra muted">
                <li>{{ 'installGuide.updates' | t }}</li>
                <li>{{ 'installGuide.remove' | t }}</li>
            </ul>
        </section>
    `,
    styles: `
        .install {
            max-width: 720px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .notice {
            margin: 0;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 14px 16px;
            border-radius: var(--radius-lg);
            background: var(--accent-soft);
            font-size: 14px;
        }

        .notice--ok {
            justify-content: flex-start;
            background: var(--success-soft, var(--accent-soft));
            color: var(--success, var(--text));
        }

        .guide {
            padding: 20px;

            h2 {
                display: flex;
                align-items: center;
                gap: 10px;
                margin: 0 0 12px;
                font-size: 17px;
            }

            ol {
                margin: 0 0 12px;
                padding-left: 22px;
                display: flex;
                flex-direction: column;
                gap: 10px;
                font-size: 15px;
                line-height: 1.5;
            }

            p {
                margin: 0;
                font-size: 13px;
            }
        }

        .extra {
            margin: 0;
            padding-left: 20px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 13px;
        }
    `,
})
export class InstallPage {
    protected readonly pwa = inject(PwaService);
    protected readonly platforms: Platform[] = ['ios', 'android', 'desktop'];
    protected readonly steps = STEPS;
    protected readonly platform = signal<Platform>(detectPlatform());
}

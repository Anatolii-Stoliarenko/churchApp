import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ButtonComponent } from '@shared/ui/atoms/button/button.component';

@Component({
    selector: 'app-not-found-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, RouterLink, TranslatePipe],
    template: `
        <section class="page not-found">
            <span class="code">404</span>
            <h1>{{ 'notFound.title' | t }}</h1>
            <p class="muted">{{ 'notFound.text' | t }}</p>
            <a routerLink="/schedule" appButton variant="primary">{{ 'notFound.back' | t }}</a>
        </section>
    `,
    styles: `
        .not-found {
            min-height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            text-align: center;
        }
        .code {
            font-family: var(--font-display);
            font-size: 72px;
            font-weight: 700;
            color: var(--accent);
            line-height: 1;
        }
    `,
})
export class NotFoundPage {}

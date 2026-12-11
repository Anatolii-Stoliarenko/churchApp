import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService } from '../../services/toast.service';
import { IconComponent } from '@shared/ui/atoms/icon/icon.component';
import { TranslatePipe } from '../../i18n/translate.pipe';

@Component({
    selector: 'app-toast-host',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent, TranslatePipe],
    template: `
        <div class="toasts" role="status" aria-live="polite">
            @for (toast of toasts.toasts(); track toast.id) {
                <div class="toast" [class]="'toast toast--' + toast.kind">
                    <app-icon [name]="toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'alert' : 'info'" [size]="18" />
                    <span class="toast__text">{{ toast.message }}</span>
                    <button type="button" class="toast__close" (click)="toasts.dismiss(toast.id)" [attr.aria-label]="'common.close' | t">
                        <app-icon name="close" [size]="16" />
                    </button>
                </div>
            }
        </div>
    `,
    styles: `
        .toasts {
            position: fixed;
            z-index: 1000;
            right: 16px;
            bottom: 16px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            width: min(380px, calc(100vw - 32px));
        }
        .toast {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 8px 10px 14px;
            border-radius: var(--radius-md);
            background: var(--surface-2);
            border: 1px solid var(--border-strong);
            box-shadow: var(--shadow-lg);
            font-size: 14px;
            animation: toast-in 0.18s ease-out;
        }
        .toast--success app-icon {
            color: var(--success);
        }
        .toast--error app-icon {
            color: var(--danger);
        }
        .toast--info app-icon {
            color: var(--accent);
        }
        .toast__text {
            flex: 1;
        }
        .toast__close {
            display: inline-flex;
            padding: 6px;
            border: 0;
            border-radius: 6px;
            background: transparent;
            color: var(--text-muted);
        }
        @media (max-width: 767px) {
            .toasts {
                left: 16px;
                right: 16px;
                bottom: calc(var(--bottom-nav-height) + 16px);
                width: auto;
            }
        }
        @keyframes toast-in {
            from {
                opacity: 0;
                transform: translateY(8px);
            }
        }
    `,
})
export class ToastHostComponent {
    protected readonly toasts = inject(ToastService);
}

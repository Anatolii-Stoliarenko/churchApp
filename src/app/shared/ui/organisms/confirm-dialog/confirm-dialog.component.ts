import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';

import { ConfirmService } from './confirm.service';
import { IconComponent } from '../../atoms/icon/icon.component';

@Component({
    selector: 'app-confirm-dialog',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent],
    template: `
        <dialog #dialog class="dialog" (cancel)="$event.preventDefault(); confirm.answer(false)" aria-labelledby="confirm-title">
            @if (confirm.pending(); as request) {
                <div class="dialog__icon" [class.dialog__icon--danger]="request.danger">
                    <app-icon [name]="request.danger ? 'trash' : 'info'" [size]="22" />
                </div>
                <h2 id="confirm-title">{{ request.title }}</h2>
                <p class="muted">{{ request.message }}</p>
                <div class="dialog__actions">
                    <button type="button" class="btn" (click)="confirm.answer(false)">{{ request.cancelLabel }}</button>
                    <button
                        type="button"
                        class="btn"
                        [class.btn--danger]="request.danger"
                        [class.btn--primary]="!request.danger"
                        (click)="confirm.answer(true)"
                    >
                        {{ request.confirmLabel }}
                    </button>
                </div>
            }
        </dialog>
    `,
    styles: `
        .dialog {
            width: min(420px, calc(100vw - 32px));
            padding: 24px;
            border: 1px solid var(--border);
            border-radius: var(--radius-xl);
            background: var(--surface);
            color: var(--text);
            box-shadow: var(--shadow-lg);
        }
        .dialog::backdrop {
            background: var(--backdrop);
        }
        .dialog h2 {
            font-size: 19px;
            margin: 14px 0 6px;
        }
        .dialog__icon {
            width: 44px;
            height: 44px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: var(--accent-soft);
            color: var(--accent);
        }
        .dialog__icon--danger {
            background: var(--danger-soft);
            color: var(--danger);
        }
        .dialog__actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            margin-top: 20px;
        }
    `,
})
export class ConfirmDialogComponent {
    protected readonly confirm = inject(ConfirmService);
    private readonly _dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

    constructor() {
        afterRenderEffect(() => {
            const dialog = this._dialog().nativeElement;
            const shouldOpen = !!this.confirm.pending();
            if (shouldOpen && !dialog.open) dialog.showModal();
            if (!shouldOpen && dialog.open) dialog.close();
        });
    }
}

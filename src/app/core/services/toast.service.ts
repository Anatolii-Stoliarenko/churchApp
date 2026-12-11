import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
    id: number;
    kind: ToastKind;
    message: string;
}

/** Lightweight replacement for MatSnackBar. Messages are already translated by the caller. */
@Injectable({ providedIn: 'root' })
export class ToastService {
    private _nextId = 1;
    readonly toasts = signal<Toast[]>([]);

    success(message: string): void {
        this._push('success', message);
    }

    error(message: string): void {
        this._push('error', message, 6000);
    }

    info(message: string): void {
        this._push('info', message);
    }

    dismiss(id: number): void {
        this.toasts.update(list => list.filter(toast => toast.id !== id));
    }

    private _push(kind: ToastKind, message: string, duration = 4000): void {
        const id = this._nextId++;
        this.toasts.update(list => [...list.slice(-3), { id, kind, message }]);
        setTimeout(() => this.dismiss(id), duration);
    }
}

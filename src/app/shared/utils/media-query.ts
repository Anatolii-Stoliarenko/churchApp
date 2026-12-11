import { DestroyRef, inject, Signal, signal } from '@angular/core';

/** Phones: the layout switches below this width (same breakpoint as the styles). */
export const PHONE_QUERY = '(max-width: 767px)';

/** Signal that follows a CSS media query; call in an injection context. */
export function mediaQuery(query: string): Signal<boolean> {
    const list = matchMedia(query);
    const matches = signal(list.matches);
    const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
    list.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => list.removeEventListener('change', onChange));
    return matches.asReadonly();
}

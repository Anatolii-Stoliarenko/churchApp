/** Local-time helpers. Reservation dates travel as `yyyy-MM-dd`, hours as `HH:mm`. */

export function toDayString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function parseDayString(day: string): Date {
    const [y, m, d] = day.slice(0, 10).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}

export function todayString(): string {
    return toDayString(new Date());
}

export function addDays(day: string, amount: number): string {
    const date = parseDayString(day);
    date.setDate(date.getDate() + amount);
    return toDayString(date);
}

/** Monday of the week that contains `day`. */
export function startOfWeek(day: string): string {
    const date = parseDayString(day);
    const offset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - offset);
    return toDayString(date);
}

export function isPastDay(day: string): boolean {
    return day < todayString();
}

/** `"18:30"` → 1110. Midnight written as `"00:00"` at the end of a range counts as 24:00. */
export function toMinutes(time: string, isEnd = false): number {
    const [h, m] = time.split(':').map(Number);
    const minutes = (h || 0) * 60 + (m || 0);
    return isEnd && minutes === 0 ? 24 * 60 : minutes;
}

export function rangesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
    return toMinutes(startA) < toMinutes(endB, true) && toMinutes(startB) < toMinutes(endA, true);
}

/** Half-hour start slots, e.g. (6, 24) → 06:00 … 23:30. */
export function halfHourSlots(fromHour: number, toHour: number): string[] {
    const slots: string[] = [];
    for (let h = fromHour; h < toHour; h++) {
        slots.push(`${String(h).padStart(2, '0')}:00`, `${String(h).padStart(2, '0')}:30`);
    }
    return slots;
}

/** End-time options after `start`: next half hour … midnight (stored as "00:00", like the existing data). */
export function endSlotsAfter(start: string, toHour: number): string[] {
    const startMin = toMinutes(start);
    const ends: string[] = [];
    for (let m = startMin + 30; m <= toHour * 60; m += 30) {
        const h = Math.floor(m / 60) % 24;
        ends.push(`${String(h).padStart(2, '0')}:${m % 60 === 0 ? '00' : '30'}`);
    }
    return ends;
}

/** 'yyyy-MM' of a 'yyyy-MM-dd' day. */
export function monthOf(day: string): string {
    return day.slice(0, 7);
}

export function monthStart(month: string): string {
    return `${month}-01`;
}

export function monthEnd(month: string): string {
    const [y, m] = month.split('-').map(Number);
    return toDayString(new Date(y, m, 0));
}

/** Every 'yyyy-MM' from `first` to `last`, both included. */
export function monthsBetween(first: string, last: string): string[] {
    const months: string[] = [];
    const [y, m] = first.split('-').map(Number);
    const date = new Date(y, m - 1, 1);
    while (toDayString(date).slice(0, 7) <= last) {
        months.push(toDayString(date).slice(0, 7));
        date.setMonth(date.getMonth() + 1);
    }
    return months;
}

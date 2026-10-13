/** Даты контактов храним как полночь локального дня (мс). Сервер и браузер — на одном ПК. */

const DAY = 24 * 60 * 60 * 1000;

export function startOfDay(t: number = Date.now()): number {
	const d = new Date(t);
	return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export const endOfDay = (t: number = Date.now()) => startOfDay(t) + DAY - 1;

/** «2026-10-20» → полночь этого дня; пусто или мусор → null. */
export function parseDay(s: string | null | undefined): number | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
	if (!m) return null;
	const t = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
	return Number.isNaN(t) ? null : t;
}

/** Полночь дня → «2026-10-20» для <input type="date">. */
export function dayInput(t: number | null | undefined): string {
	if (t == null) return '';
	const d = new Date(t);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Через сколько дней от сегодня (отрицательное — просрочено). */
export const daysFromToday = (t: number) => Math.round((startOfDay(t) - startOfDay()) / DAY);

export const addDays = (days: number) => startOfDay() + days * DAY;

/** «сегодня», «завтра», «через 3 дн.», «просрочено на 2 дн.», «20 окт.». */
export function dayLabel(t: number): string {
	const n = daysFromToday(t);
	if (n === 0) return 'сегодня';
	if (n === 1) return 'завтра';
	if (n === -1) return 'вчера';
	if (n < 0) return `просрочено на ${-n} дн.`;
	if (n < 7) return `через ${n} дн.`;
	return new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

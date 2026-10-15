// Оформление: светлый/тёмный режим и цвет акцента. Хранится в localStorage этого браузера.
export type Mode = 'dark' | 'light';
export type Accent = 'orange' | 'green';

export const ACCENTS: { id: Accent; label: string }[] = [
	{ id: 'orange', label: 'Оранжевый' },
	{ id: 'green', label: 'Зелёный' }
];

export const theme = $state({
	mode: 'dark' as Mode,
	accent: 'orange' as Accent
});

/** Читает то, что выставил скрипт в app.html до отрисовки. */
export function loadTheme() {
	const d = document.documentElement.dataset;
	theme.mode = d.mode === 'light' ? 'light' : 'dark';
	theme.accent = d.accent === 'green' ? 'green' : 'orange';
	syncThemeColor();
}

export function setMode(mode: Mode) {
	theme.mode = mode;
	apply('mode', mode);
}

export function setAccent(accent: Accent) {
	theme.accent = accent;
	apply('accent', accent);
}

function apply(key: 'mode' | 'accent', value: string) {
	document.documentElement.dataset[key] = value;
	try {
		localStorage.setItem(`ms-${key}`, value);
	} catch {
		// Приватный режим — тема просто не запомнится.
	}
	syncThemeColor();
}

function syncThemeColor() {
	const color = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

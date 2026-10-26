/** Приведение контактов к единому виду — для показа и для поиска дублей. */

const firstOf = (raw: string) => raw.split(/[;,\n]/)[0].trim();

/**
 * Адрес из внутренней сети: IP-адреса 10.x, 127.x, 169.254.x, 172.16–31.x, 192.168.x, 100.64–127.x (Tailscale),
 * IPv6 loopback / локальные, имена .local, .lan, .internal. Теги OSM правит кто угодно, поэтому сервис
 * не должен открывать такие адреса своим браузером.
 */
export function isPrivateHost(hostname: string): boolean {
	const h = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
	if (/\.(local|lan|internal|localdomain|home\.arpa)$/.test(h) || h === 'localhost' || h.endsWith('.localhost')) return true;
	const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
	if (v4) {
		const [a, b] = [Number(v4[1]), Number(v4[2])];
		return (
			a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
			(a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
		);
	}
	if (h.includes(':')) return h === '::' || h === '::1' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || h.startsWith('::ffff:');
	return false;
}

/** «www.Clinic.ru/» → «http://www.clinic.ru», мусор → ''. */
export function normalizeWebsite(raw: string | null | undefined): string {
	if (!raw) return '';
	let s = firstOf(String(raw));
	if (!s) return '';
	if (!/^https?:\/\//i.test(s)) {
		if (/^[a-z]+:/i.test(s)) return ''; // mailto:, tel: и т.п.
		s = 'http://' + s.replace(/^\/+/, '');
	}
	let u: URL;
	try {
		u = new URL(s);
	} catch {
		return '';
	}
	if (!u.hostname.includes('.')) return '';
	if (isPrivateHost(u.hostname)) return ''; // сайт из OSM или CSV не должен вести во внутреннюю сеть этого ПК
	const path = u.pathname === '/' ? '' : u.pathname;
	return `${u.protocol}//${u.host.toLowerCase()}${path}${u.search}`;
}

/** Домен без www — ключ для поиска дублей. */
export function websiteHost(url: string | null | undefined): string {
	if (!url) return '';
	try {
		return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
	} catch {
		return '';
	}
}

/** Российские номера → «+7 (843) 123-45-67», остальные — как есть, но без мусора. */
export function normalizePhone(raw: string | null | undefined): string {
	if (!raw) return '';
	const s = firstOf(String(raw));
	let d = s.replace(/\D/g, '');
	if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = '7' + d.slice(1);
	else if (d.length === 10 && d[0] === '9') d = '7' + d;
	if (d.length === 11 && d[0] === '7') {
		return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}`;
	}
	return d.length >= 5 ? s.replace(/[^\d+()\- ]/g, '').trim() : '';
}

/** Последние 10 цифр — ключ для поиска дублей. */
export function phoneKey(phone: string | null | undefined): string {
	const d = (phone ?? '').replace(/\D/g, '');
	return d.length >= 10 ? d.slice(-10) : '';
}

export function normalizeEmail(raw: string | null | undefined): string {
	if (!raw) return '';
	const s = firstOf(String(raw)).replace(/^mailto:/i, '').toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
}

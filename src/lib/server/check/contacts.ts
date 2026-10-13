import { normalizeEmail, normalizePhone, phoneKey, websiteHost } from '../normalize.js';

/** Контакты, найденные на сайте: главная и страница «Контакты». */
export interface SiteContacts {
	emails: string[];
	phones: string[];
	socials: string[];
}

export interface PageLink {
	href: string;
	text: string;
}

export const emptyContacts = (): SiteContacts => ({ emails: [], phones: [], socials: [] });

// Картинки вида logo@2x.png, служебные почты конструкторов и счётчиков, примеры из шаблонов.
const JUNK_EMAIL =
	/\.(png|jpe?g|gif|svg|webp|css|js)$|@(\d+x\.|example\.|domain\.|sentry|wixpress\.com|mysite\.|site\.ru$|email\.com$|mail\.com$)|^(name|user|your|test|email|info@example)@/i;

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,10}/gi;
// Российские номера: +7 / 8, затем 10 цифр с любыми разделителями.
const PHONE_RE = /(?:\+7|(?<!\d)8)[\s \-–(]*\d{3}[\s \-–)]*\d{3}[\s \-–]*\d{2}[\s \-–]*\d{2}(?!\d)/g;

const SOCIAL_HOSTS = /^(?:[a-z]+\.)?(vk\.com|vk\.ru|t\.me|telegram\.me|wa\.me|api\.whatsapp\.com|ok\.ru|instagram\.com|youtube\.com|dzen\.ru|rutube\.ru|max\.ru|viber\.click)$/i;
// Кнопки «поделиться» и виджеты — не страницы бизнеса.
const SOCIAL_JUNK = /share|sharer|widget|intent|\/away\.php|\/login|joinchat$|\/s\/|\/embed\//i;

/** Ссылка на соцсеть бизнеса в виде https://host/path без хвостов; '' — не соцсеть. */
export function socialLink(href: string): string {
	let u: URL;
	try {
		u = new URL(href);
	} catch {
		return '';
	}
	if (!/^https?:$/.test(u.protocol) || !SOCIAL_HOSTS.test(u.hostname)) return '';
	if (SOCIAL_JUNK.test(u.pathname + u.search)) return '';
	const path = u.pathname.replace(/\/+$/, '');
	const host = u.hostname.replace(/^(www|m)\./i, '').toLowerCase();
	// wa.me/79001234567 и api.whatsapp.com/send?phone=… — номер важнее пути.
	if (host === 'api.whatsapp.com') {
		const phone = (u.searchParams.get('phone') ?? '').replace(/\D/g, '');
		return phone ? `https://wa.me/${phone}` : '';
	}
	if (!path || path === '/') return '';
	return `https://${host}${path}`;
}

/** Достаёт почты, телефоны и соцсети из ссылок и текста страницы. */
export function extractContacts(links: PageLink[], text: string): SiteContacts {
	const emails = new Set<string>();
	const phones = new Set<string>();
	const phoneKeys = new Set<string>();
	const socials = new Set<string>();

	const addEmail = (raw: string) => {
		const e = normalizeEmail(decodeSafe(raw.replace(/^mailto:/i, '').split('?')[0]));
		if (e && !JUNK_EMAIL.test(e)) emails.add(e);
	};
	const addPhone = (raw: string) => {
		const p = normalizePhone(raw);
		const k = phoneKey(p);
		if (!p.startsWith('+7') || !k || phoneKeys.has(k)) return;
		phoneKeys.add(k);
		phones.add(p);
	};

	// Ссылки надёжнее текста — сначала они, порядок сохраняется.
	for (const { href } of links) {
		if (/^mailto:/i.test(href)) addEmail(href);
		else if (/^tel:/i.test(href)) addPhone(decodeSafe(href.slice(4)));
		else {
			const s = socialLink(href);
			if (s) socials.add(s);
		}
	}
	for (const m of text.matchAll(EMAIL_RE)) addEmail(m[0]);
	for (const m of text.matchAll(PHONE_RE)) addPhone(m[0]);

	return { emails: [...emails].slice(0, 5), phones: [...phones].slice(0, 5), socials: [...socials].slice(0, 8) };
}

/** Объединяет контакты двух страниц без повторов. */
export function mergeContacts(a: SiteContacts, b: SiteContacts): SiteContacts {
	const uniq = (x: string[], y: string[], n: number) => [...new Set([...x, ...y])].slice(0, n);
	const keys = new Set(a.phones.map(phoneKey));
	return {
		emails: uniq(a.emails, b.emails, 5),
		phones: [...a.phones, ...b.phones.filter((p) => !keys.has(phoneKey(p)))].slice(0, 5),
		socials: uniq(a.socials, b.socials, 8)
	};
}

/** Ссылка на страницу контактов того же сайта; '' — не нашли. */
export function contactsPageUrl(links: PageLink[], pageUrl: string): string {
	const host = websiteHost(pageUrl);
	for (const { href, text } of links) {
		if (!/контакт|contact|kontakt|как (нас )?найти|адрес/i.test(text + ' ' + href)) continue;
		let u: URL;
		try {
			u = new URL(href, pageUrl);
		} catch {
			continue;
		}
		if (!/^https?:$/.test(u.protocol) || websiteHost(u.href) !== host) continue;
		u.hash = '';
		if (u.href.replace(/\/$/, '') === pageUrl.replace(/#.*$/, '').replace(/\/$/, '')) continue;
		return u.href;
	}
	return '';
}

/** Почта на домене сайта — скорее всего, рабочая. Её ставим первой. */
export function bestEmail(emails: string[], site: string): string {
	const host = websiteHost(site);
	return emails.find((e) => host && e.endsWith('@' + host)) ?? emails[0] ?? '';
}

function decodeSafe(s: string): string {
	try {
		return decodeURIComponent(s);
	} catch {
		return s;
	}
}

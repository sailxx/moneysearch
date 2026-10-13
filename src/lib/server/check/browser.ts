import dns from 'node:dns/promises';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Browser, BrowserContext, Page } from 'playwright';
import { dataDir } from '../db.js';
import { contactsPageUrl, extractContacts, mergeContacts, type PageLink } from './contacts.js';
import { copyrightYear, detectStub, isSocialUrl, type SiteFacts } from './evaluate.js';

// Браузер лежит в папке проекта (.browsers, ставится `npm run browsers`): терминал приложения
// может не давать серверу читать AppData. Playwright читает путь один раз при загрузке —
// поэтому задаём его до импорта.
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve('.browsers');
const { chromium, devices } = await import('playwright');

const MOBILE = devices['Pixel 7'];
const DESKTOP = { viewport: { width: 1366, height: 800 }, locale: 'ru-RU' };

let browser: Browser | null = null;
let uses = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

/** Один браузер на все проверки; перезапуск каждые 40 сайтов, закрытие после 2 минут простоя. */
async function getBrowser(): Promise<Browser> {
	if (idleTimer) clearTimeout(idleTimer);
	if (browser && (uses >= 40 || !browser.isConnected())) {
		await browser.close().catch(() => {});
		browser = null;
	}
	if (!browser) {
		browser = await chromium.launch();
		uses = 0;
	}
	uses++;
	return browser;
}

export function releaseBrowserSoon() {
	if (idleTimer) clearTimeout(idleTimer);
	idleTimer = setTimeout(async () => {
		await browser?.close().catch(() => {});
		browser = null;
	}, 120_000);
}

export const shotsDir = () => join(dataDir(), 'shots');
export const shotPath = (leadId: number, kind: 'mobile' | 'desktop') => join(shotsDir(), `${leadId}-${kind}.jpg`);

const short = (msg: string) => {
	const m = msg.match(/net::(ERR_[A-Z0-9_]+)/);
	if (m) return NET_ERRORS[m[1]] ?? m[1];
	if (/timeout/i.test(msg)) return 'не загрузился за 30 секунд';
	return msg.split('\n')[0].slice(0, 120);
};

const NET_ERRORS: Record<string, string> = {
	ERR_NAME_NOT_RESOLVED: 'домен не существует или не настроен',
	ERR_CONNECTION_REFUSED: 'сервер не принимает соединения',
	ERR_CONNECTION_TIMED_OUT: 'сервер не отвечает',
	ERR_CONNECTION_RESET: 'сервер оборвал соединение',
	ERR_CONNECTION_CLOSED: 'сервер закрыл соединение',
	ERR_ADDRESS_UNREACHABLE: 'сервер недоступен',
	ERR_TOO_MANY_REDIRECTS: 'бесконечные перенаправления',
	ERR_EMPTY_RESPONSE: 'сервер вернул пустой ответ',
	ERR_SSL_PROTOCOL_ERROR: 'ошибка SSL',
	ERR_TIMED_OUT: 'сервер не отвечает',
	ERR_HTTP2_PROTOCOL_ERROR: 'сервер ответил с ошибкой протокола',
	ERR_HTTP_RESPONSE_CODE_FAILURE: 'сервер вернул ошибку',
	ERR_INVALID_RESPONSE: 'сервер вернул некорректный ответ',
	ERR_CERT_COMMON_NAME_INVALID: 'сертификат выдан на другой домен',
	ERR_CERT_DATE_INVALID: 'сертификат просрочен'
};

/** Домена нет (NXDOMAIN) или его DNS-серверы сломаны (SERVFAIL) — сайт мёртв, VPN ни при чём. */
export async function domainDead(url: string): Promise<boolean> {
	let host: string;
	try {
		host = new URL(url).hostname;
	} catch {
		return false;
	}
	const ask = (fn: (h: string) => Promise<unknown>) =>
		Promise.race([
			fn(host).then(
				() => 'ok',
				(e: NodeJS.ErrnoException) => e.code ?? 'error'
			),
			new Promise<string>((r) => setTimeout(() => r('timeout'), 8000))
		]);
	const v4 = await ask(dns.resolve4);
	if (v4 === 'ok') return false;
	if (v4 === 'ENODATA' && (await ask(dns.resolve6)) === 'ok') return false;
	return ['ENOTFOUND', 'ENODATA', 'ESERVFAIL'].includes(v4);
}

const isCertError = (msg: string) => /ERR_CERT_|ERR_SSL_|SSL_ERROR/i.test(msg);

function emptyFacts(url: string): SiteFacts {
	return {
		url,
		finalUrl: url,
		socialOnly: false,
		status: null,
		error: null,
		sslError: false,
		loadMs: null,
		bytes: 0,
		requests: 0,
		jsErrors: 0,
		brokenImages: 0,
		title: '',
		hasDescription: false,
		hasH1: false,
		hasViewport: false,
		horizontalScroll: false,
		smallTextShare: 0,
		hasTelLink: false,
		hasForm: false,
		hasCta: false,
		hasMessenger: false,
		copyrightYear: null,
		generator: '',
		jquery: '',
		oldTech: [],
		tableLayout: false,
		oldDoctype: false,
		stub: null,
		textLength: 0,
		psiPerformance: null
	};
}

/** Открывает страницу; при ошибке сертификата повторяет, не проверяя его. */
async function openPage(
	b: Browser,
	options: object,
	url: string
): Promise<{
	ctx: BrowserContext;
	page: Page;
	status: number | null;
	loadMs: number | null;
	sslError: boolean;
	jsErrors: () => number;
}> {
	let sslError = false;
	for (;;) {
		const ctx = await b.newContext({ ...options, ignoreHTTPSErrors: sslError, locale: 'ru-RU' });
		const page = await ctx.newPage();
		let jsErrors = 0;
		page.on('pageerror', () => jsErrors++);
		const started = Date.now();
		try {
			const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
			let loadMs: number | null = null;
			try {
				await page.waitForLoadState('load', { timeout: 20_000 });
				loadMs = Date.now() - started;
			} catch {
				/* не дождались load — значит, очень медленный */
			}
			await page.waitForLoadState('networkidle', { timeout: 3_000 }).catch(() => {});
			return { ctx, page, status: resp?.status() ?? null, loadMs, sslError, jsErrors: () => jsErrors };
		} catch (e) {
			await ctx.close().catch(() => {});
			if (!sslError && isCertError((e as Error).message)) {
				sslError = true;
				continue;
			}
			throw e;
		}
	}
}

/** Обходит главную как посетитель с телефона, затем делает скриншот с компьютера. */
export async function collectFacts(url: string, leadId: number, year: number): Promise<SiteFacts> {
	const facts = emptyFacts(url);
	if (isSocialUrl(url)) {
		facts.socialOnly = true;
		return facts;
	}

	const b = await getBrowser();
	mkdirSync(shotsDir(), { recursive: true });

	let opened;
	try {
		opened = await openPage(b, MOBILE, url);
	} catch (e) {
		facts.error = short((e as Error).message);
		// По https не открылся — пробуем http: бывает, что сертификата нет вовсе или его режет сеть.
		try {
			if (!url.startsWith('https:')) throw e;
			opened = await openPage(b, MOBILE, url.replace(/^https:/, 'http:'));
			facts.error = null;
		} catch {
			// Через VPN мёртвый домен выглядит как таймаут — спрашиваем DNS сами.
			if (await domainDead(url)) facts.error = NET_ERRORS.ERR_NAME_NOT_RESOLVED;
			return facts;
		}
	}
	const { ctx, page } = opened;
	try {
		facts.status = opened.status;
		facts.loadMs = opened.loadMs;
		facts.sslError = opened.sslError;
		facts.finalUrl = page.url();

		const info = await page.evaluate(() => {
			const d = document;
			// Ссылки страницы для поиска контактов: href уже абсолютный.
			const links = Array.from(d.querySelectorAll('a[href]'))
				.slice(0, 800)
				.map((a) => ({ href: (a as HTMLAnchorElement).href, text: ((a as HTMLElement).innerText || '').trim().slice(0, 60) }));
			const text = (d.body?.innerText ?? '').replace(/\s+/g, ' ').trim();
			const html = d.documentElement.outerHTML.slice(0, 400_000);

			// Доля текста мельче 12px среди видимых текстовых элементов.
			let small = 0;
			let total = 0;
			for (const el of Array.from(d.body?.querySelectorAll('p, li, a, span, td, div') ?? []).slice(0, 1500)) {
				const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim().length > 3);
				if (!own) continue;
				const cs = getComputedStyle(el);
				if (cs.display === 'none' || cs.visibility === 'hidden') continue;
				total++;
				if (parseFloat(cs.fontSize) < 12) small++;
			}

			const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
			const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
			const bytes = res.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), nav?.transferSize ?? 0);

			const imgs = Array.from(d.images);
			const ctaRe =
				/запис(аться|ь)|заказ(ать|ть)|оставить заявку|отправить заявку|заявк|позвонить|перезвон|купить|в корзину|рассчитать|узнать (цену|стоимость)|получить|консультац|забронир|оформить|связаться/i;
			const buttons = Array.from(d.querySelectorAll('button, a, input[type=submit], input[type=button]'));

			const w = window as unknown as { jQuery?: { fn?: { jquery?: string } } };
			const dt = d.doctype;
			return {
				title: d.title ?? '',
				text: text.slice(0, 20000),
				links,
				textLength: text.length,
				hasDescription: !!d.querySelector('meta[name="description" i][content]:not([content=""])'),
				hasH1: !!d.querySelector('h1'),
				hasViewport: !!d.querySelector('meta[name="viewport" i]'),
				horizontalScroll: d.documentElement.scrollWidth > window.innerWidth + 8,
				smallTextShare: total ? small / total : 0,
				hasTelLink: !!d.querySelector('a[href^="tel:" i]'),
				hasForm: Array.from(d.querySelectorAll('form')).some(
					(f) => f.querySelectorAll('input:not([type=hidden]), textarea').length >= 1 && !/search|поиск/i.test(f.outerHTML.slice(0, 300))
				),
				hasCta: buttons.some((el) => ctaRe.test((el as HTMLElement).innerText || (el as HTMLInputElement).value || '')),
				hasMessenger: !!d.querySelector('a[href*="wa.me" i], a[href*="whatsapp" i], a[href*="t.me/" i], a[href*="viber" i]'),
				generator: d.querySelector('meta[name="generator" i]')?.getAttribute('content') ?? '',
				jquery: w.jQuery?.fn?.jquery ?? '',
				oldTech: [
					/\.swf\b|<embed[^>]+flash|application\/x-shockwave-flash/i.test(html) && 'Flash',
					!!d.querySelector('frameset, frame') && 'фреймы',
					!!d.querySelector('marquee, blink') && 'бегущая строка',
					/\.ucoz\.|narod\.ru/i.test(html) && 'uCoz/Narod'
				].filter(Boolean) as string[],
				// Вёрстка таблицами: широкая таблица с вложенными таблицами — каркас страницы,
				// или много <font>/<center>. Одиночные такие теги часто вставляет движок — их не считаем.
				tableLayout:
					Array.from(d.querySelectorAll('table')).some(
						(t) => t.getBoundingClientRect().width > window.innerWidth * 0.9 && t.querySelectorAll('table').length >= 2
					) ||
					d.querySelectorAll('font, center').length >= 10 ||
					!!d.querySelector('body[bgcolor]'),
				oldDoctype: !dt || !!dt.publicId,
				requests: res.length + 1,
				bytes,
				brokenImages: imgs.filter((i) => i.complete && i.naturalWidth === 0 && !!i.currentSrc).length
			};
		});

		facts.title = info.title;
		facts.textLength = info.textLength;
		facts.hasDescription = info.hasDescription;
		facts.hasH1 = info.hasH1;
		facts.hasViewport = info.hasViewport;
		facts.horizontalScroll = info.horizontalScroll;
		facts.smallTextShare = Math.round(info.smallTextShare * 100) / 100;
		facts.hasTelLink = info.hasTelLink;
		facts.hasForm = info.hasForm;
		facts.hasCta = info.hasCta;
		facts.hasMessenger = info.hasMessenger;
		facts.generator = info.generator;
		facts.jquery = info.jquery;
		facts.oldTech = info.oldTech;
		facts.tableLayout = info.tableLayout;
		facts.oldDoctype = info.oldDoctype;
		facts.requests = info.requests;
		facts.bytes = info.bytes;
		facts.brokenImages = info.brokenImages;
		facts.copyrightYear = copyrightYear(info.text, year);
		facts.stub = detectStub(info.title, info.text);
		facts.jsErrors = opened.jsErrors();

		await page.screenshot({ path: shotPath(leadId, 'mobile'), type: 'jpeg', quality: 70 }).catch(() => {});

		facts.contacts = extractContacts(info.links, info.text);
		const more = await contactsPage(page, info.links);
		if (more) facts.contacts = mergeContacts(facts.contacts, more);
	} finally {
		await ctx.close().catch(() => {});
	}

	// Скриншот с компьютера — только для живых сайтов.
	if (facts.status !== null && facts.status < 400) {
		try {
			const desk = await openPage(b, DESKTOP, facts.finalUrl);
			await desk.page.screenshot({ path: shotPath(leadId, 'desktop'), type: 'jpeg', quality: 70 }).catch(() => {});
			await desk.ctx.close().catch(() => {});
		} catch {
			/* без скриншота с компьютера обойдёмся */
		}
	}
	return facts;
}

/** Открывает страницу «Контакты», если она есть, и собирает контакты с неё. */
async function contactsPage(page: Page, links: PageLink[]) {
	const url = contactsPageUrl(links, page.url());
	if (!url) return null;
	try {
		await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15_000 });
		await page.waitForLoadState('load', { timeout: 5_000 }).catch(() => {});
		const got = await page.evaluate(() => ({
			text: (document.body?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 20000),
			links: Array.from(document.querySelectorAll('a[href]'))
				.slice(0, 800)
				.map((a) => ({ href: (a as HTMLAnchorElement).href, text: '' }))
		}));
		return extractContacts(got.links, got.text);
	} catch {
		return null;
	}
}

/** HTML → PDF A4 тем же браузером, что проверяет сайты. */
export async function renderPdf(html: string): Promise<Buffer> {
	const b = await getBrowser();
	const ctx = await b.newContext();
	try {
		const page = await ctx.newPage();
		await page.setContent(html, { waitUntil: 'load', timeout: 30_000 });
		await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {}); // шрифт с Google Fonts
		return await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
	} finally {
		await ctx.close().catch(() => {});
		releaseBrowserSoon();
	}
}

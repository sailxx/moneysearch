import type { Problem } from '#lib/constants.js';
import type { SiteContacts } from './contacts.js';

/** Всё, что проверка узнала о сайте. Хранится в базе, чтобы пересчитывать баллы без повторного обхода. */
export interface SiteFacts {
	url: string;
	finalUrl: string;
	/** Ссылка ведёт в соцсеть или каталог вместо сайта. */
	socialOnly: boolean;
	/** Код ответа главной; null — страница не открылась. */
	status: number | null;
	error: string | null;
	sslError: boolean;
	/** До события load, мс; null — не дождались. */
	loadMs: number | null;
	bytes: number;
	requests: number;
	jsErrors: number;
	brokenImages: number;
	title: string;
	hasDescription: boolean;
	hasH1: boolean;
	hasViewport: boolean;
	/** На телефоне страница шире экрана. */
	horizontalScroll: boolean;
	/** Доля текста мельче 12px на телефоне, 0–1. */
	smallTextShare: number;
	hasTelLink: boolean;
	hasForm: boolean;
	hasCta: boolean;
	hasMessenger: boolean;
	copyrightYear: number | null;
	generator: string;
	jquery: string;
	oldTech: string[];
	tableLayout: boolean;
	oldDoctype: boolean;
	/** Заглушка хостинга, истёкший домен, «в разработке» и т.п. */
	stub: string | null;
	textLength: number;
	/** PageSpeed Insights для телефона, 0–100; null — не проверяли. */
	psiPerformance: number | null;
	/** Оценка внешнего вида локальным ИИ по скриншотам (если включён). */
	aiDesign?: { score: number; verdict: string; notes: string[] } | null;
	/** Почты, телефоны и соцсети с главной и страницы «Контакты». У старых проверок нет. */
	contacts?: SiteContacts;
}

const SOCIAL_HOST =
	/(^|\.)(instagram\.com|facebook\.com|fb\.com|vk\.com|vk\.ru|ok\.ru|t\.me|telegram\.me|wa\.me|whatsapp\.com|taplink\.cc|taplink\.ws|linktr\.ee|youtube\.com|tiktok\.com|business\.site|2gis\.[a-z]+|yandex\.[a-z]+|google\.com|goo\.gl|avito\.ru|profi\.ru|yell\.ru|zoon\.ru|flamp\.ru|prodoctorov\.ru|napopravku\.ru)$/i;

const FREE_HOST =
	/(\.(wixsite\.com|tilda\.ws|ucoz\.(ru|net|com|ua|org|site)|narod\.ru|narod2\.ru|blogspot\.com|wordpress\.com|weebly\.com|jimdosite\.com|jimdofree\.com|nethouse\.ru|webflow\.io|squarespace\.com|github\.io|netlify\.app|vercel\.app|ukit\.me|mya5\.ru|okis\.ru|turbo\.site|wix\.com|my1\.ru|at\.ua|3dn\.ru|clan\.su|do\.am|usite\.pro|tb\.ru|ru\.com)|^sites\.google\.com)$/i;

export function hostOf(url: string): string {
	try {
		return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
	} catch {
		return '';
	}
}

export const isSocialUrl = (url: string) => SOCIAL_HOST.test(hostOf(url));

/** Фразы со страниц-заглушек. Проверяются по заголовку и началу текста. */
const STUBS: [RegExp, string][] = [
	[/срок регистрации домена.{0,40}ист[её]к|domain (name )?(has )?expired|домен.{0,20}не продл/i, 'Истёк срок регистрации домена'],
	[/домен.{0,30}прода[её]тся|domain.{0,30}(is )?for sale|buy this domain|купить (этот )?домен/i, 'Домен выставлен на продажу'],
	[/account (has been )?suspended|аккаунт.{0,30}(заблокирован|приостановлен)|хостинг.{0,30}(заблокирован|приостановлен|не оплачен)|сайт.{0,20}(заблокирован|отключ[её]н)/i, 'Хостинг отключён или заблокирован'],
	[/сайт.{0,30}(находится )?в разработке|under construction|coming soon|сайт скоро (откроется|заработает)/i, 'Вместо сайта — «в разработке»'],
	[/^index of \/|welcome to nginx|apache2? (ubuntu |debian )?default page|it works!|default web site page|iis windows server|hello world!?$|домен.{0,40}(не )?(настроен|припаркован|зарегистрирован в)|parked (free|domain)/i, 'Пустая заглушка хостинга'],
	[/технические работы|maintenance mode|сайт временно недоступен/i, 'Сайт закрыт на техработы']
];

export function detectStub(title: string, text: string): string | null {
	const sample = `${title}\n${text.slice(0, 1500)}`.trim();
	for (const [re, label] of STUBS) if (re.test(sample)) return label;
	return null;
}

/** Самый поздний год в «© 2012», «© 2012–2019», «Copyright 2015». */
export function copyrightYear(text: string, year: number): number | null {
	const re = /(?:©|\(c\)|copyright|все права защищены)[^\d\n]{0,40}((?:19|20)\d{2})(?:\s*[-–—]\s*((?:19|20)\d{2}))?/gi;
	let best: number | null = null;
	for (const m of text.matchAll(re)) {
		const y = Number(m[2] || m[1]);
		if (y <= year && (best === null || y > best)) best = y;
	}
	return best;
}

const DEAD_DOMAIN = /домен не существует/;
/** Ниже порога «плохой сайт»: не знаем, плох ли сайт, пока человек его не откроет. */
const UNREACHABLE_POINTS = 10;

/** Балл «плохости» 0–100 и список проблем, от самых весомых. Чистая функция. */
export function evaluate(f: SiteFacts, year: number): { score: number; problems: Problem[] } {
	const problems: Problem[] = [];
	const add = (code: string, points: number, text: string) => problems.push({ code, points, text });
	const done = () => {
		problems.sort((a, b) => b.points - a.points);
		return { score: Math.min(100, problems.reduce((s, p) => s + p.points, 0)), problems };
	};

	if (f.socialOnly) {
		add('social', 70, 'Вместо сайта — страница в соцсети или каталоге');
		return done();
	}
	if (f.status === null) {
		// Домена нет — сайт точно мёртв. Таймаут или обрыв часто значат другое: российские сайты
		// не пускают зарубежные адреса, а ПК выходит в сеть через VPN. Такие отмечаем «проверить вручную».
		if (!f.error || DEAD_DOMAIN.test(f.error)) add('down', 90, `Сайт не открывается${f.error ? ` (${f.error})` : ''}`);
		else add('unreachable', UNREACHABLE_POINTS, `Не открылся с этого ПК (${f.error}) — откройте сами: сайт может не пускать VPN`);
		return done();
	}
	if (f.status === 403 || f.status === 451) {
		add('unreachable', UNREACHABLE_POINTS, `Сайт ответил ${f.status} «доступ запрещён» — откройте сами: возможно, не пускает VPN`);
		return done();
	}
	if (f.status >= 400) {
		add('http_error', 80, `Сайт отвечает ошибкой ${f.status}`);
		return done();
	}
	if (f.stub) {
		add('stub', 85, f.stub);
		return done();
	}
	if (isSocialUrl(f.finalUrl)) {
		add('social_redirect', 65, 'Сайт перенаправляет в соцсеть или каталог');
		return done();
	}
	if (f.textLength < 80 && !f.hasForm) add('empty', 30, 'На главной почти нет текста');

	if (FREE_HOST.test(hostOf(f.finalUrl))) add('free_host', 15, 'Бесплатный поддомен конструктора вместо своего домена');
	if (f.sslError) add('ssl', 20, 'Браузер предупреждает об опасности: битый SSL-сертификат');
	else if (!f.finalUrl.startsWith('https:')) add('no_https', 15, 'Нет HTTPS — браузер пишет «Не защищено»');

	if (!f.hasViewport) add('no_viewport', 25, 'Не адаптирован под телефоны');
	else if (f.horizontalScroll) add('h_scroll', 15, 'На телефоне страница шире экрана, приходится листать вбок');
	if (f.smallTextShare > 0.3) add('small_text', 10, 'На телефоне мелкий, трудночитаемый текст');

	if (f.loadMs === null || f.loadMs > 8000) add('slow', 15, 'Очень долго загружается (больше 8 секунд)');
	else if (f.loadMs > 4000) add('slowish', 8, `Медленно загружается (${(f.loadMs / 1000).toFixed(1)} с)`);
	if (f.psiPerformance !== null) {
		if (f.psiPerformance < 30) add('psi_bad', 15, `Google PageSpeed для телефона: ${f.psiPerformance} из 100`);
		else if (f.psiPerformance < 50) add('psi_low', 8, `Google PageSpeed для телефона: ${f.psiPerformance} из 100`);
	}
	if (f.bytes > 6_000_000) add('heavy', 8, `Тяжёлая страница: ${(f.bytes / 1_000_000).toFixed(1)} МБ`);

	if (!f.hasCta && !f.hasForm) add('no_cta', 10, 'Нет формы заявки и кнопки «Записаться» / «Заказать»');
	if (!f.hasTelLink) add('no_tel', 5, 'Телефон нельзя набрать одним нажатием');

	if (f.copyrightYear !== null) {
		const age = year - f.copyrightYear;
		if (age >= 6) add('old_copyright', 15, `В подвале © ${f.copyrightYear} — сайт давно не обновлялся`);
		else if (age >= 3) add('old_copyright', 8, `В подвале © ${f.copyrightYear} — сайт давно не обновлялся`);
	}
	if (f.oldTech.length) add('old_tech', 15, `Устаревшие технологии: ${f.oldTech.join(', ')}`);
	if (f.tableLayout) add('tables', 10, 'Вёрстка таблицами — так делали в 2000-х');
	if (f.oldDoctype) add('old_doctype', 5, 'Устаревший HTML 4 / XHTML');
	if (/^1\./.test(f.jquery)) add('old_jquery', 5, `Старая библиотека jQuery ${f.jquery}`);
	if (/joomla! 1\.|ucoz|narod/i.test(f.generator)) add('old_cms', 10, `Устаревшая платформа: ${f.generator}`);

	if (f.aiDesign) {
		const { score, verdict } = f.aiDesign;
		if (score <= 3) add('ai_design', 20, `Внешний вид сайта устарел (ИИ: ${score}/10)${verdict ? ` — ${verdict}` : ''}`);
		else if (score <= 5) add('ai_design', 10, `Внешний вид сайта средний (ИИ: ${score}/10)${verdict ? ` — ${verdict}` : ''}`);
	}

	if (!f.title.trim()) add('no_title', 5, 'Нет заголовка страницы — плохо для поиска');
	if (!f.hasDescription) add('no_description', 5, 'Нет описания для поисковиков (meta description)');
	if (!f.hasH1) add('no_h1', 3, 'Нет главного заголовка H1');
	if (f.brokenImages >= 3) add('broken_images', 5, `Не грузятся картинки: ${f.brokenImages}`);
	if (f.jsErrors >= 5) add('js_errors', 5, `Ошибки в скриптах: ${f.jsErrors}`);

	return done();
}

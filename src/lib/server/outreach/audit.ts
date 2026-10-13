import { existsSync, readFileSync } from 'node:fs';
import type { Problem } from '#lib/constants.js';
import { shotPath } from '../check/browser.js';
import type { SiteFacts } from '../check/evaluate.js';
import type { Lead } from '../leads.js';
import { clientProblems, GROUP_TITLES } from './explain.js';
import type { Studio } from './templates.js';

const esc = (s: string) =>
	s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

/** Скриншот как data: URI (для PDF) или как ссылка (для просмотра в браузере). */
function shot(lead: Lead, kind: 'mobile' | 'desktop', embed: boolean): string | null {
	const file = shotPath(lead.id, kind);
	if (!existsSync(file)) return null;
	if (!embed) return `/shots/${lead.id}-${kind}.jpg?v=${lead.checked_at ?? ''}`;
	return 'data:image/jpeg;base64,' + readFileSync(file).toString('base64');
}

function verdict(quality: number) {
	if (quality < 40) return { text: 'Сайт теряет клиентов', color: '#d23c2c' };
	if (quality < 70) return { text: 'Есть серьёзные недочёты', color: '#d88a00' };
	return { text: 'Хорошее состояние, есть что улучшить', color: '#1f9d55' };
}

/** HTML-документ разбора сайта для клиента. embed — вшить картинки (нужно для PDF). */
export function auditHtml(lead: Lead, problems: Problem[], facts: SiteFacts | null, studio: Studio, embed: boolean): string {
	const quality = 100 - (lead.score ?? 0);
	const v = verdict(quality);
	const cp = clientProblems(problems);
	const date = new Date(lead.checked_at ?? Date.now()).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
	const mobile = shot(lead, 'mobile', embed);
	const desktop = shot(lead, 'desktop', embed);
	const name = studio.studio_name || 'Веб-студия';
	const contacts = [studio.sender_name, ...studio.sender_contacts.split('\n'), studio.studio_site]
		.map((s) => s.trim())
		.filter(Boolean);

	const facts_ = facts && facts.status !== null && !facts.socialOnly
		? [
				['Загрузка', facts.loadMs === null ? 'дольше 20 секунд' : `${(facts.loadMs / 1000).toFixed(1)} с`],
				...(facts.psiPerformance !== null ? [['Google PageSpeed (телефон)', `${facts.psiPerformance} из 100`]] : []),
				['Адаптация под телефон', facts.hasViewport && !facts.horizontalScroll ? 'есть' : 'нет'],
				['Защищённое соединение', facts.finalUrl.startsWith('https:') && !facts.sslError ? 'есть' : 'нет'],
				['Форма заявки или кнопка записи', facts.hasForm || facts.hasCta ? 'есть' : 'нет'],
				['Мессенджеры на сайте', facts.hasMessenger ? 'есть' : 'нет']
			]
		: [];

	return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Разбор сайта ${esc(host(lead.website))} — ${esc(name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
	@page { size: A4; margin: 14mm 14mm 16mm; }
	* { box-sizing: border-box; }
	body { margin: 0; background: #fff; color: #111; font: 14px/1.5 'Inter Tight', 'Segoe UI', Arial, sans-serif; }
	.page { max-width: 820px; margin: 0 auto; padding: 32px 24px 48px; }
	@media print { .page { padding: 0; } .noprint { display: none; } }
	header { display: flex; align-items: center; gap: 12px; padding-bottom: 18px; border-bottom: 2px solid #050505; }
	.logo { width: 40px; height: 40px; border-radius: 9px; background: #050505; color: #f4f4f2; display: grid; place-items: center; font-weight: 800; font-size: 22px; }
	.studio { font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
	.date { margin-left: auto; color: #666; font-size: 12px; }
	h1 { font-size: 30px; line-height: 1.15; margin: 28px 0 4px; letter-spacing: -.01em; }
	.sub { color: #555; margin: 0 0 24px; }
	.score { display: flex; gap: 20px; align-items: center; padding: 18px 20px; border-radius: 14px; background: #f4f4f2; break-inside: avoid; }
	.num { font-size: 44px; font-weight: 800; line-height: 1; }
	.num small { font-size: 16px; color: #777; font-weight: 600; }
	.bar { height: 8px; border-radius: 4px; background: #e2e2de; overflow: hidden; margin-top: 8px; }
	.bar i { display: block; height: 100%; }
	.verdict { font-weight: 700; font-size: 17px; }
	h2 { font-size: 19px; margin: 32px 0 12px; }
	.shots { display: flex; gap: 16px; align-items: flex-start; break-inside: avoid; }
	.shots figure { margin: 0; }
	.shots img { display: block; border: 1px solid #ddd; border-radius: 10px; }
	.shots .m img { width: 170px; }
	.shots .d img { width: 100%; max-width: 560px; }
	.shots .d { flex: 1; }
	figcaption { font-size: 12px; color: #777; margin-top: 4px; }
	.problem { padding: 14px 0; border-top: 1px solid #e6e6e2; break-inside: avoid; }
	.problem .g { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #d23c2c; }
	.problem .t { font-weight: 700; font-size: 16px; margin: 2px 0 4px; }
	.problem p { margin: 2px 0; color: #333; }
	.problem .fix { color: #1f6f3f; }
	table { width: 100%; border-collapse: collapse; break-inside: avoid; }
	td { padding: 7px 0; border-top: 1px solid #eee; }
	td:last-child { text-align: right; font-weight: 600; }
	.offer { margin-top: 32px; padding: 22px 24px; border-radius: 14px; background: #050505; color: #f4f4f2; break-inside: avoid; }
	.offer h2 { margin: 0 0 8px; color: #fff; }
	.offer ul { margin: 8px 0 14px; padding-left: 20px; }
	.offer .price { font-weight: 700; font-size: 17px; }
	.offer .contacts { margin-top: 12px; color: rgba(244,244,242,.75); }
	footer { margin-top: 24px; color: #888; font-size: 11px; }
	.noprint { position: fixed; right: 16px; bottom: 16px; }
	.noprint a { display: inline-block; background: #050505; color: #fff; padding: 10px 16px; border-radius: 8px; text-decoration: none; font-weight: 600; }
</style></head>
<body><div class="page">
<header>
	<div class="logo">${esc(name.charAt(0).toUpperCase())}</div>
	<div class="studio">${esc(name)}</div>
	<div class="date">${esc(date)}</div>
</header>

<h1>Разбор сайта ${esc(host(lead.website))}</h1>
<p class="sub">${esc([lead.name, lead.city].filter(Boolean).join(', '))}</p>

<div class="score">
	<div class="num">${quality}<small> / 100</small></div>
	<div style="flex:1">
		<div class="verdict" style="color:${v.color}">${esc(v.text)}</div>
		<div class="bar"><i style="width:${Math.max(quality, 3)}%;background:${v.color}"></i></div>
		<div style="font-size:12px;color:#777;margin-top:6px">Оценка по ${cp.length ? 'найденным проблемам' : 'итогам проверки'}: чем выше, тем лучше сайт работает на привлечение клиентов.</div>
	</div>
</div>

${
	mobile || desktop
		? `<h2>Как сайт выглядит сейчас</h2>
<div class="shots">
	${mobile ? `<figure class="m"><img src="${mobile}" alt=""><figcaption>С телефона</figcaption></figure>` : ''}
	${desktop ? `<figure class="d"><img src="${desktop}" alt=""><figcaption>С компьютера</figcaption></figure>` : ''}
</div>`
		: ''
}

${
	cp.length
		? `<h2>Что мешает сайту приводить клиентов</h2>
${cp
	.map(
		(p) => `<div class="problem">
	<div class="g">${esc(GROUP_TITLES[p.group] ?? '')}</div>
	<div class="t">${esc(cap(p.short))}${p.code === 'stub' || p.code === 'old_copyright' ? ` <span style="font-weight:500;color:#777">(${esc(p.detail)})</span>` : ''}</div>
	<p>${esc(p.why)}</p>
	<p class="fix">Как исправить: ${esc(p.fix)}</p>
</div>`
	)
	.join('\n')}`
		: `<h2>Серьёзных проблем не нашлось</h2><p>Сайт в хорошем состоянии. Его можно усилить: добавить быстрые кнопки мессенджеров, отзывы и онлайн-запись.</p>`
}

${
	facts_.length
		? `<h2>Коротко о проверке</h2>
<table>${facts_.map(([k, val]) => `<tr><td>${esc(k)}</td><td>${esc(val)}</td></tr>`).join('')}</table>`
		: ''
}

<div class="offer">
	<h2>Что можем сделать</h2>
	<ul>
		<li>Современный сайт, удобный с телефона</li>
		<li>Кнопки записи и звонка, заявки сразу в WhatsApp или Telegram</li>
		<li>Быстрая загрузка и защищённое соединение</li>
		<li>Базовая настройка для Яндекса и Google</li>
	</ul>
	${studio.offer ? `<div class="price">${esc(studio.offer)}</div>` : ''}
	${contacts.length ? `<div class="contacts">${contacts.map(esc).join(' · ')}</div>` : ''}
</div>

<footer>Проверка выполнена автоматически ${esc(date)}. Сайт открывался в браузере как с телефона и с компьютера.</footer>
</div>
${embed ? '' : `<div class="noprint"><a href="audit.pdf" download>Скачать PDF</a></div>`}
</body></html>`;
}

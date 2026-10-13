import type { Problem } from '#lib/constants.js';
import { clientProblems } from './explain.js';

export const TEMPLATE_KEYS = ['tpl_subject', 'tpl_email', 'tpl_message', 'tpl_call'] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export const TEMPLATE_TITLES: Record<TemplateKey, string> = {
	tpl_subject: 'Тема письма',
	tpl_email: 'Письмо',
	tpl_message: 'Сообщение в мессенджер',
	tpl_call: 'Сценарий звонка'
};

export const DEFAULT_TEMPLATES: Record<TemplateKey, string> = {
	tpl_subject: '{{тема}}',
	tpl_email: `Здравствуйте!

{{зацепка}}
{{проблемы}}

Меня зовут {{имя}}, я из студии {{студия}}. Мы делаем быстрые современные сайты, которые удобно смотреть с телефона и которые присылают заявки сразу в WhatsApp или Telegram. {{предложение}}

{{призыв}}

С уважением,
{{имя}}
{{студия}} · {{сайт_студии}}
{{контакты}}`,
	tpl_message: `Здравствуйте! {{повод}} Я {{имя}} из студии {{студия}}, делаем сайты под ключ. {{предложение}} {{призыв}}`,
	tpl_call: `1. Приветствие
«Здравствуйте! Меня зовут {{имя}}, студия {{студия}}. Подскажите, кто у вас отвечает за сайт и рекламу?»

2. Повод для звонка
«{{повод}}»

3. Что видим
{{проблемы}}

4. Вопрос
«Скажите, клиенты сейчас приходят к вам больше из интернета или по рекомендациям?»

5. Предложение
«Мы делаем сайты под ключ: удобные с телефона, с кнопками записи, заявки приходят сразу в мессенджер. {{предложение}} {{призыв}}»

Если возражают
— «Сайт у нас уже есть» → «Да, я его смотрел — поэтому и звоню: {{главная_проблема}}. Пришлю разбор, посмотрите сами — это ни к чему не обязывает».
— «Дорого» → «{{предложение}} Обычно сайт окупается с нескольких заявок».
— «Клиентов хватает» → «Отлично! Можно я всё же пришлю разбор — пригодится, когда решите расти?»
— «Пришлите на почту» → «Конечно. Как к вам обращаться и на какой адрес отправить?»`
};

/** Подсказка в настройках: какие переменные есть. */
export const VARIABLES: Record<string, string> = {
	компания: 'название бизнеса',
	город: 'город',
	ниша: 'ниша',
	сайт: 'адрес сайта бизнеса',
	тема: 'тема письма под ситуацию',
	зацепка: 'первая фраза под ситуацию: нет сайта, не открывается, плохой',
	повод: 'то же, коротко, одной фразой',
	проблемы: 'до трёх главных проблем списком',
	главная_проблема: 'самая серьёзная проблема',
	призыв: 'предложение бесплатного разбора или макета',
	имя: 'ваше имя',
	студия: 'название студии',
	сайт_студии: 'сайт студии',
	контакты: 'ваши контакты',
	предложение: 'цена и сроки'
};

export interface Studio {
	studio_name: string;
	studio_site: string;
	sender_name: string;
	sender_contacts: string;
	offer: string;
}

export interface LeadForText {
	name: string;
	city: string;
	category: string;
	website: string;
	site_status: string;
	score: number | null;
}

type Situation = 'no_site' | 'unchecked' | 'down' | 'stub' | 'social' | 'bad' | 'ok';

const hostOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

function situation(lead: LeadForText, problems: Problem[], threshold: number): Situation {
	if (!lead.website) return 'no_site';
	if (lead.site_status !== 'checked' || lead.score === null) return 'unchecked';
	const top = [...problems].sort((a, b) => b.points - a.points)[0]?.code;
	if (top === 'unreachable') return 'unchecked';
	if (top === 'stub') return 'stub';
	if (top === 'down' || top === 'http_error') return 'down';
	if (top === 'social' || top === 'social_redirect') return 'social';
	return lead.score >= threshold / 2 ? 'bad' : 'ok';
}

/** Значения переменных для шаблонов по данным лида. */
export function templateVars(lead: LeadForText, problems: Problem[], studio: Studio, threshold: number): Record<string, string> {
	const site = hostOf(lead.website);
	const company = lead.name;
	const cp = clientProblems(problems);
	const sit = situation(lead, problems, threshold);
	const main = cp[0]?.short ?? '';
	const stubText = problems.find((p) => p.code === 'stub')?.text ?? '';

	const hooks: Record<Situation, { hook: string; short: string; subject: string }> = {
		no_site: {
			hook: `Нашёл «${company}» на картах, но сайта у вас не нашёл. Сейчас большинство клиентов сначала ищут услуги в интернете — и попадают на сайты конкурентов.`,
			short: `Нашёл «${company}» на картах, но сайта у вас не нашёл.`,
			subject: `Сайт для «${company}»`
		},
		unchecked: {
			hook: `Посмотрел ваш сайт ${site}.`,
			short: `Посмотрел ваш сайт ${site}.`,
			subject: `${company}: ваш сайт`
		},
		down: {
			hook: `Хотел посмотреть ваш сайт ${site}, но он не открывается — похоже, клиенты сейчас тоже его не видят.`,
			short: `Ваш сайт ${site} сейчас не открывается.`,
			subject: `${company}: ваш сайт не открывается`
		},
		stub: {
			hook: `Зашёл на ${site} — вместо сайта там техническая страница${stubText ? ` («${stubText.toLowerCase()}»)` : ''}. Клиенты, которые ищут вас в интернете, видят именно её.`,
			short: `На ${site} вместо сайта открывается техническая страница.`,
			subject: `${company}: на вашем домене не работает сайт`
		},
		social: {
			hook: `Нашёл «${company}» на картах — вместо сайта у вас указана страница в соцсети.`,
			short: `Вместо сайта у «${company}» указана страница в соцсети.`,
			subject: `Сайт для «${company}»`
		},
		bad: {
			hook: `Посмотрел ваш сайт ${site} с телефона и заметил несколько вещей, из-за которых вы, скорее всего, теряете заявки:`,
			short: `Посмотрел ваш сайт ${site}: ${main}.`,
			subject: `${company}: что мешает сайту приводить клиентов`
		},
		ok: {
			hook: `Посмотрел ваш сайт ${site} — в целом он рабочий, но есть что улучшить:`,
			short: `Посмотрел ваш сайт ${site}: ${main || 'есть что улучшить'}.`,
			subject: `${company}: как сайту приводить больше клиентов`
		}
	};

	// Разбирать есть что, только если сайт открывается.
	const hasSite = sit === 'bad' || sit === 'ok' || sit === 'unchecked';
	const listed = sit === 'bad' || sit === 'ok' || sit === 'unchecked' ? cp.slice(0, 3) : [];
	return {
		компания: company,
		город: lead.city,
		ниша: lead.category,
		сайт: site,
		тема: hooks[sit].subject,
		зацепка: hooks[sit].hook,
		повод: hooks[sit].short,
		проблемы: listed.map((p) => `— ${p.short};`).join('\n').replace(/;$/, '.'),
		главная_проблема: main || 'сайт можно сделать заметно удобнее для клиентов',
		призыв: hasSite
			? 'Могу бесплатно прислать подробный разбор вашего сайта со скриншотами и показать, как его улучшить. Интересно?'
			: sit === 'down' || sit === 'stub'
				? 'Могу бесплатно показать, как может выглядеть новый сайт на вашем домене. Интересно?'
				: 'Могу за пару дней бесплатно показать, как может выглядеть ваш сайт. Интересно?',
		имя: studio.sender_name,
		студия: studio.studio_name,
		сайт_студии: studio.studio_site,
		контакты: studio.sender_contacts,
		предложение: studio.offer
	};
}

/** Подставляет {{переменные}} и убирает пустоты от незаполненных. */
export function render(tpl: string, vars: Record<string, string>): string {
	return tpl
		.replace(/\{\{\s*([\p{L}_]+)\s*\}\}/gu, (m, k: string) => (k in vars ? vars[k] : m))
		.split('\n')
		.map((l) =>
			l
				.replace(/[ \t]{2,}/g, ' ')
				.replace(/\s+$/, '')
				.replace(/^ /, '')
				.replace(/^\s*·\s*|\s*·\s*$/g, '')
		)
		.join('\n')
		.replace(/^[\s·,]+$/gm, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

import { describe, expect, it } from 'vitest';
import { clientProblems } from './explain.js';
import { DEFAULT_TEMPLATES, render, templateVars, type Studio } from './templates.js';

const studio: Studio = {
	studio_name: 'Студия',
	studio_site: 'studio.ru',
	sender_name: 'Иван',
	sender_contacts: 'Telegram: @ivan',
	offer: 'Лендинг — от 10 000 ₽.'
};
const lead = { name: 'Улыбка', city: 'Казань', category: 'Стоматологии', website: 'https://ulybka.ru/', site_status: 'checked', score: 60 };

describe('тексты обращений', () => {
	it('проблемы для клиента: по одной на группу, от самых весомых', () => {
		const cp = clientProblems([
			{ code: 'tables', points: 10, text: '' },
			{ code: 'no_viewport', points: 25, text: '' },
			{ code: 'old_tech', points: 15, text: '' },
			{ code: 'unknown_code', points: 50, text: '' }
		]);
		expect(cp.map((p) => p.group)).toEqual(['mobile', 'outdated']);
	});

	it('плохой сайт: зацепка, список проблем, подпись', () => {
		const vars = templateVars(lead, [{ code: 'no_viewport', points: 25, text: '' }, { code: 'no_cta', points: 10, text: '' }], studio, 40);
		const email = render(DEFAULT_TEMPLATES.tpl_email, vars);
		expect(email).toContain('Посмотрел ваш сайт ulybka.ru с телефона');
		expect(email).toContain('— сайт не подстроен под телефон');
		expect(email).toMatch(/«Записаться».*\.$/m);
		expect(email).toContain('Иван\nСтудия · studio.ru\nTelegram: @ivan');
		expect(render(DEFAULT_TEMPLATES.tpl_subject, vars)).toBe('Улыбка: что мешает сайту приводить клиентов');
		expect(email).not.toMatch(/\{\{|\n{3}/);
	});

	it('нет сайта, заглушка, не открывается', () => {
		const none = templateVars({ ...lead, website: '', site_status: 'unknown', score: null }, [], studio, 40);
		expect(none.зацепка).toMatch(/сайта у вас не нашёл/);
		expect(none.призыв).toMatch(/как может выглядеть ваш сайт/);
		expect(none.проблемы).toBe('');

		const stub = templateVars({ ...lead, score: 85 }, [{ code: 'stub', points: 85, text: 'Истёк срок регистрации домена' }], studio, 40);
		expect(stub.зацепка).toContain('«истёк срок регистрации домена»');

		const down = templateVars({ ...lead, score: 90 }, [{ code: 'down', points: 90, text: '' }], studio, 40);
		expect(down.тема).toBe('Улыбка: ваш сайт не открывается');
	});

	it('пустые переменные не оставляют следов', () => {
		const empty = { ...studio, studio_site: '', offer: '', sender_contacts: '' };
		const text = render(DEFAULT_TEMPLATES.tpl_email, templateVars(lead, [], empty, 40));
		expect(text).toMatch(/С уважением,\nИван\nСтудия$/);
		expect(render('Привет, {{неизвестная}}!', {})).toBe('Привет, {{неизвестная}}!');
	});
});

describe('выгрузка и ИИ', () => {
	it('CSV для Excel: BOM, точка с запятой, кавычки', async () => {
		const { exportCsv } = await import('../export.js');
		const csv = exportCsv([
			{ name: 'Ромашка; ООО', category: '', city: 'Казань', address: '', phone: '', email: '', website: '', site_status: 'unknown', score: null, problems: '[]', status: 'new', next_contact_at: null, notes: 'сказал "перезвоните"', socials: '' } as never
		]);
		expect(csv.startsWith('﻿Название;Ниша;')).toBe(true);
		expect(csv).toContain('"Ромашка; ООО";;Казань');
		expect(csv).toContain('"сказал ""перезвоните"""');
	});

	it('оценка дизайна ИИ влияет на балл', async () => {
		const { evaluate } = await import('../check/evaluate.js');
		const base = {
			url: 'https://a.ru', finalUrl: 'https://a.ru/', socialOnly: false, status: 200, error: null, sslError: false, loadMs: 1000,
			bytes: 1, requests: 1, jsErrors: 0, brokenImages: 0, title: 't', hasDescription: true, hasH1: true, hasViewport: true,
			horizontalScroll: false, smallTextShare: 0, hasTelLink: true, hasForm: true, hasCta: true, hasMessenger: true,
			copyrightYear: null, generator: '', jquery: '', oldTech: [], tableLayout: false, oldDoctype: false, stub: null,
			textLength: 1000, psiPerformance: null
		};
		expect(evaluate({ ...base, aiDesign: { score: 2, verdict: 'как в 2008 году', notes: [] } }, 2026)).toMatchObject({
			score: 20,
			problems: [{ code: 'ai_design', text: 'Внешний вид сайта устарел (ИИ: 2/10) — как в 2008 году' }]
		});
		expect(evaluate({ ...base, aiDesign: { score: 8, verdict: '', notes: [] } }, 2026).score).toBe(0);
		expect(clientProblems([{ code: 'ai_design', points: 20, text: '' }])[0].group).toBe('design');
	});
});

import { createServer, type Server } from 'node:http';
import { mkdtempSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { copyrightYear, detectStub, evaluate, type SiteFacts } from './evaluate.js';

const base: SiteFacts = {
	url: 'https://good.ru',
	finalUrl: 'https://good.ru/',
	socialOnly: false,
	status: 200,
	error: null,
	sslError: false,
	loadMs: 1500,
	bytes: 900_000,
	requests: 30,
	jsErrors: 0,
	brokenImages: 0,
	title: 'Клиника',
	hasDescription: true,
	hasH1: true,
	hasViewport: true,
	horizontalScroll: false,
	smallTextShare: 0.05,
	hasTelLink: true,
	hasForm: true,
	hasCta: true,
	hasMessenger: true,
	copyrightYear: 2026,
	generator: '',
	jquery: '3.7.1',
	oldTech: [],
	tableLayout: false,
	oldDoctype: false,
	stub: null,
	textLength: 3000,
	psiPerformance: null
};

describe('evaluate', () => {
	it('хороший сайт — 0', () => {
		expect(evaluate(base, 2026)).toEqual({ score: 0, problems: [] });
	});

	it('мёртвый сайт и заглушки — сразу высокий балл', () => {
		expect(evaluate({ ...base, status: null, error: 'домен не существует' }, 2026).score).toBe(90);
		expect(evaluate({ ...base, status: 503 }, 2026).score).toBe(80);
		expect(evaluate({ ...base, stub: 'Истёк срок регистрации домена' }, 2026).problems[0].text).toMatch(/Истёк/);
		expect(evaluate({ ...base, socialOnly: true }, 2026).score).toBe(70);
		expect(evaluate({ ...base, finalUrl: 'https://vk.com/clinic' }, 2026).score).toBe(65);
	});

	it('старый сайт набирает много баллов, проблемы по убыванию', () => {
		const r = evaluate(
			{
				...base,
				finalUrl: 'http://old.narod.ru/',
				hasViewport: false,
				loadMs: 9000,
				copyrightYear: 2014,
				oldTech: ['Flash'],
				tableLayout: true,
				oldDoctype: true,
				jquery: '1.4.2',
				hasCta: false,
				hasForm: false,
				hasTelLink: false,
				hasDescription: false
			},
			2026
		);
		expect(r.score).toBe(100);
		expect(r.problems[0].code).toBe('no_viewport');
		const pts = r.problems.map((p) => p.points);
		expect(pts).toEqual([...pts].sort((a, b) => b - a));
		expect(r.problems.map((p) => p.code)).toContain('free_host');
	});

	it('не открылся из-за VPN — не плохой сайт, а «проверить вручную»', () => {
		for (const r of [
			evaluate({ ...base, status: null, error: 'не загрузился за 30 секунд' }, 2026),
			evaluate({ ...base, status: null, error: 'сервер закрыл соединение' }, 2026),
			evaluate({ ...base, status: 403 }, 2026)
		]) {
			expect(r.problems.map((p) => p.code)).toEqual(['unreachable']);
			expect(r.score).toBeLessThan(40);
		}
	});

	it('PageSpeed и битый сертификат', () => {
		expect(evaluate({ ...base, psiPerformance: 25 }, 2026).score).toBe(15);
		expect(evaluate({ ...base, psiPerformance: 45 }, 2026).score).toBe(8);
		expect(evaluate({ ...base, sslError: true }, 2026).problems.map((p) => p.code)).toEqual(['ssl']);
	});
});

describe('распознавание', () => {
	it('год в подвале', () => {
		expect(copyrightYear('© 2009–2017 ООО «Зуб»', 2026)).toBe(2017);
		expect(copyrightYear('Copyright 2015. Все права защищены 2019', 2026)).toBe(2019);
		expect(copyrightYear('© ООО Ромашка, 2021 г.', 2026)).toBe(2021);
		expect(copyrightYear('телефон 2030-40-50', 2026)).toBeNull();
		expect(copyrightYear('© 2031', 2026)).toBeNull();
	});
	it('заглушки', () => {
		expect(detectStub('', 'Срок регистрации домена maxsmile.ru истёк')).toMatch(/Истёк/);
		expect(detectStub('Домен продаётся', '')).toMatch(/продажу/);
		expect(detectStub('Index of /', 'Index of / ..')).toMatch(/заглушка/);
		expect(detectStub('Стоматология', 'Лечим зубы с 2005 года')).toBeNull();
	});
});

describe('проверка в настоящем браузере', () => {
	let server: Server;
	let origin = '';
	const dir = mkdtempSync(join(tmpdir(), 'ms-shots-'));

	beforeAll(async () => {
		process.env.MONEYSEARCH_DB = join(dir, 'test.db');
		server = createServer((req, res) => {
			if (req.url === '/old') {
				res.setHeader('Content-Type', 'text/html; charset=utf-8');
				res.end(`<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
					<html><head><title>ООО Ромашка</title></head>
					<body bgcolor="#ffffff"><table width="1000"><tr><td><font size="1">Добро пожаловать на наш сайт!</font>
					<img src="/nope1.png"><img src="/nope2.png"><img src="/nope3.png">
					<marquee>Скидки!</marquee><p>Звоните: 8 (843) 000-00-00</p><p>© 2011 ООО Ромашка</p><a href="/contacts">Контакты</a></td></tr></table></body></html>`);
			} else if (req.url === '/contacts') {
				res.setHeader('Content-Type', 'text/html; charset=utf-8');
				res.end('<html><body><a href="mailto:romashka@yandex.ru">Почта</a> <a href="https://vk.com/romashka">ВК</a></body></html>');
			} else {
				res.statusCode = 404;
				res.end();
			}
		});
		await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
		const addr = server.address();
		origin = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
	});

	afterAll(async () => {
		server.close();
		rmSync(dir, { recursive: true, force: true });
	});

	it(
		'старая страница',
		async () => {
			const { collectFacts, shotPath } = await import('./browser.js');
			const facts = await collectFacts(`${origin}/old`, 1, 2026);
			expect(facts).toMatchObject({
				status: 200,
				hasViewport: false,
				oldDoctype: true,
				tableLayout: true,
				oldTech: ['бегущая строка'],
				copyrightYear: 2011,
				hasTelLink: false,
				hasForm: false,
				brokenImages: 3
			});
			expect(facts.contacts).toEqual({
				emails: ['romashka@yandex.ru'],
				phones: ['+7 (843) 000-00-00'],
				socials: ['https://vk.com/romashka']
			});
			expect(existsSync(shotPath(1, 'mobile'))).toBe(true);
			expect(evaluate(facts, 2026).score).toBe(100);

			const dead = await collectFacts('http://127.0.0.1:1/', 2, 2026);
			expect(dead.status).toBeNull();
			expect(dead.error).toBeTruthy();
		},
		90_000
	);
});

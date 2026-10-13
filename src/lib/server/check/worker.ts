import { rmSync } from 'node:fs';
import type { Problem } from '#lib/constants.js';
import { db, now } from '../db.js';
import { getSetting, setSetting } from '../settings.js';
import { phoneKey } from '../normalize.js';
import { collectFacts, releaseBrowserSoon, shotPath } from './browser.js';
import { bestEmail, type SiteContacts } from './contacts.js';
import { evaluate, type SiteFacts } from './evaluate.js';
import { pageSpeed } from './pagespeed.js';

const MAX_ATTEMPTS = 3;

interface CheckerState {
	started: boolean;
	current: { id: number; name: string; website: string; since: number } | null;
	lastError: string;
}

// В dev-режиме Vite перезагружает модули — держим одну очередь на процесс.
const g = globalThis as { __moneysearchChecker?: CheckerState };
const state: CheckerState = (g.__moneysearchChecker ??= { started: false, current: null, lastError: '' });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const isPaused = () => getSetting('checker_paused') === '1';
export const setPaused = (p: boolean) => setSetting('checker_paused', p ? '1' : '');

export function checkerStatus() {
	const counts = db()
		.prepare(
			`SELECT sum(site_status = 'pending') AS queued, sum(site_status = 'checked') AS checked,
				sum(site_status = 'error') AS failed FROM leads WHERE excluded = ''`
		)
		.get() as { queued: number | null; checked: number | null; failed: number | null };
	return {
		queued: counts.queued ?? 0,
		checked: counts.checked ?? 0,
		failed: counts.failed ?? 0,
		down: downCount(),
		paused: isPaused(),
		current: state.current,
		lastError: state.lastError
	};
}

/** Проверяет один сайт и сохраняет результат. Ошибки самой проверки (не сайта) — исключением. */
export async function checkLead(id: number) {
	const lead = db().prepare('SELECT id, website FROM leads WHERE id = ?').get(id) as
		| { id: number; website: string }
		| undefined;
	if (!lead?.website) return;
	const year = new Date().getFullYear();
	const [facts, psi] = await Promise.all([
		collectFacts(lead.website, id, year),
		pageSpeed(lead.website, getSetting('pagespeed_key'))
	]);
	facts.psiPerformance = psi;
	saveResult(id, facts, year);
}

function saveResult(id: number, facts: SiteFacts, year: number) {
	const { score, problems } = evaluate(facts, year);
	db()
		.prepare(
			`UPDATE leads SET site_status = 'checked', score = ?, problems = ?, site_facts = ?, site_final_url = ?,
				checked_at = ?, check_error = '', check_attempts = 0, check_priority = 0
			 WHERE id = ?`
		)
		.run(score, JSON.stringify(problems), JSON.stringify(facts), facts.finalUrl, now(), id);
	if (facts.contacts) fillContacts(id, facts.contacts);
}

/** Дописывает в лида контакты с сайта: пустые почту и телефон, новые соцсети. Введённое руками не трогает. */
export function fillContacts(id: number, c: SiteContacts) {
	const lead = db().prepare('SELECT email, phone, socials, website FROM leads WHERE id = ?').get(id) as
		| { email: string; phone: string; socials: string; website: string }
		| undefined;
	if (!lead) return;
	const email = lead.email || bestEmail(c.emails, lead.website);
	const phone = lead.phone || c.phones[0] || '';
	const have = new Set(lead.socials.toLowerCase().split(/\s+/).filter(Boolean).map((s) => s.replace(/\/+$/, '')));
	const added = c.socials.filter((s) => !have.has(s.toLowerCase()));
	const socials = [lead.socials.trim(), ...added].filter(Boolean).join(' ');
	if (email === lead.email && phone === lead.phone && socials === lead.socials) return;
	db()
		.prepare('UPDATE leads SET email = ?, phone = ?, phone_key = ?, socials = ? WHERE id = ?')
		.run(email, phone, phoneKey(phone), socials, id);
}

/** Пересчитывает баллы по сохранённым фактам — после правки правил оценки. Браузер не нужен. */
export function rescoreAll() {
	const d = db();
	const rows = d.prepare("SELECT id, site_facts, checked_at FROM leads WHERE site_status = 'checked' AND site_facts <> ''").all() as {
		id: number;
		site_facts: string;
		checked_at: number;
	}[];
	const upd = d.prepare('UPDATE leads SET score = ?, problems = ? WHERE id = ?');
	d.exec('BEGIN');
	for (const r of rows) {
		const { score, problems } = evaluate(JSON.parse(r.site_facts), new Date(r.checked_at).getFullYear());
		upd.run(score, JSON.stringify(problems), r.id);
	}
	d.exec('COMMIT');
}

/** Поставить сайт в начало очереди. */
export function requeue(id: number) {
	db()
		.prepare(
			"UPDATE leads SET site_status = 'pending', check_priority = 1, check_attempts = 0, check_error = '' WHERE id = ? AND website <> ''"
		)
		.run(id);
}

const DOWN = `site_status = 'checked' AND site_facts <> '' AND json_extract(site_facts, '$.status') IS NULL
	AND NOT json_extract(site_facts, '$.socialOnly') AND excluded = ''`;

/** Сколько сайтов при последней проверке не открылись. */
export const downCount = () => (db().prepare(`SELECT count(*) AS n FROM leads WHERE ${DOWN}`).get() as { n: number }).n;

/** Перепроверить неоткрывшиеся сайты: они бывают недоступны временно. */
export function requeueDown() {
	db().prepare(`UPDATE leads SET site_status = 'pending', check_attempts = 0 WHERE ${DOWN}`).run();
}

export function requeueFailed() {
	db().prepare("UPDATE leads SET site_status = 'pending', check_attempts = 0 WHERE site_status = 'error'").run();
}

/** Удаляет скриншоты лида (при удалении лида или смене сайта). */
export function removeShots(id: number) {
	for (const k of ['mobile', 'desktop'] as const) rmSync(shotPath(id, k), { force: true });
}

function nextLead() {
	return db()
		.prepare(
			"SELECT id, name, website FROM leads WHERE site_status = 'pending' AND website <> '' AND excluded = '' ORDER BY check_priority DESC, id LIMIT 1"
		)
		.get() as { id: number; name: string; website: string } | undefined;
}

async function loop() {
	for (;;) {
		const lead = isPaused() ? undefined : nextLead();
		if (!lead) {
			releaseBrowserSoon();
			await sleep(5000);
			continue;
		}
		state.current = { ...lead, since: now() };
		try {
			await checkLead(lead.id);
			state.lastError = '';
		} catch (e) {
			const msg = (e as Error).message.split('\n')[0];
			state.lastError = `${lead.name}: ${msg}`;
			console.error('Проверка сайта', lead.website, msg);
			db()
				.prepare(
					`UPDATE leads SET check_attempts = check_attempts + 1, check_error = ?, check_priority = 0,
						site_status = CASE WHEN check_attempts + 1 >= ? THEN 'error' ELSE 'pending' END
					 WHERE id = ?`
				)
				.run(msg, MAX_ATTEMPTS, lead.id);
			await sleep(2000);
		} finally {
			state.current = null;
		}
	}
}

/** Запускает фоновую проверку один раз на процесс. */
export function startChecker() {
	if (state.started || process.env.MONEYSEARCH_NO_CHECKER) return;
	state.started = true;
	rescoreAll();
	loop();
}

export function parseProblems(json: string): Problem[] {
	try {
		const v = JSON.parse(json || '[]');
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

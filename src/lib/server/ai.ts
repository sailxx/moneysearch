import { existsSync, readFileSync } from 'node:fs';
import { shotPath } from './check/browser.js';
import { evaluate, type SiteFacts } from './check/evaluate.js';
import { db } from './db.js';
import { badThreshold, getSetting } from './settings.js';

/** Локальная модель через Ollama: бесплатно, без интернета. Модель должна понимать картинки. */
export const DEFAULT_AI_URL = 'http://127.0.0.1:11434';
export const DEFAULT_AI_MODEL = 'qwen2.5vl:3b';

export function aiConfig() {
	return {
		url: (getSetting('ai_url') || DEFAULT_AI_URL).replace(/\/+$/, ''),
		model: getSetting('ai_model') || DEFAULT_AI_MODEL,
		enabled: getSetting('ai_enabled') === '1'
	};
}

export interface AiStatus {
	running: boolean;
	models: string[];
	hasModel: boolean;
}

/** Запущена ли Ollama и скачана ли нужная модель. */
export async function aiStatus(): Promise<AiStatus> {
	const { url, model } = aiConfig();
	try {
		const r = await fetch(url + '/api/tags', { signal: AbortSignal.timeout(2000) });
		const j = (await r.json()) as { models?: { name: string }[] };
		const models = (j.models ?? []).map((m) => m.name);
		const want = model.includes(':') ? model : model + ':latest';
		return { running: true, models, hasModel: models.includes(want) };
	} catch {
		return { running: false, models: [], hasModel: false };
	}
}

async function chat(
	messages: { role: 'system' | 'user'; content: string; images?: string[] }[],
	opts: { format?: object; timeoutMs?: number } = {}
): Promise<string> {
	const { url, model } = aiConfig();
	const r = await fetch(url + '/api/chat', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ model, messages, stream: false, format: opts.format, options: { temperature: 0.4 } }),
		signal: AbortSignal.timeout(opts.timeoutMs ?? 300_000)
	});
	const j = (await r.json()) as { message?: { content?: string }; error?: string };
	if (!r.ok || j.error) throw new Error(j.error || `Ollama ответила ${r.status}`);
	return (j.message?.content ?? '').trim();
}

export interface AiDesign {
	/** 1 — выглядит как сайт из 2000-х или сломан, 10 — современный и аккуратный. */
	score: number;
	verdict: string;
	notes: string[];
}

const DESIGN_SCHEMA = {
	type: 'object',
	properties: {
		score: { type: 'integer', minimum: 1, maximum: 10 },
		verdict: { type: 'string' },
		notes: { type: 'array', items: { type: 'string' }, maxItems: 3 }
	},
	required: ['score', 'verdict', 'notes']
};

/** Оценка внешнего вида по скриншотам телефона и компьютера. */
export async function reviewDesign(leadId: number): Promise<AiDesign> {
	const images = (['mobile', 'desktop'] as const)
		.map((k) => shotPath(leadId, k))
		.filter((f) => existsSync(f))
		.map((f) => readFileSync(f).toString('base64'));
	if (!images.length) throw new Error('Нет скриншотов сайта — сначала проверьте сайт');

	const text = await chat(
		[
			{
				role: 'system',
				content:
					'Ты опытный веб-дизайнер. Оцениваешь главные страницы сайтов малого бизнеса по скриншотам. Отвечаешь только JSON, по-русски, без выдумок: только то, что видно на скриншотах.'
			},
			{
				role: 'user',
				content:
					'На скриншотах главная страница сайта: первый — с телефона, второй — с компьютера. ' +
					'Оцени от 1 до 10, насколько сайт выглядит современно и аккуратно и насколько клиенту понятно, что делать (записаться, позвонить). ' +
					'1 — выглядит как сайт из 2000-х или сломан, 5 — средне, 10 — современный и аккуратный. ' +
					'verdict — одно короткое предложение. notes — до трёх конкретных замечаний, которые видно на скриншотах.',
				images
			}
		],
		{ format: DESIGN_SCHEMA }
	);
	const j = JSON.parse(text) as Partial<AiDesign>;
	const score = Math.min(10, Math.max(1, Math.round(Number(j.score) || 5)));
	return {
		score,
		verdict: String(j.verdict ?? '').slice(0, 300),
		notes: (Array.isArray(j.notes) ? j.notes : []).map((n) => String(n).slice(0, 200)).slice(0, 3)
	};
}

/** Сохраняет оценку ИИ в факты сайта и пересчитывает балл. */
export function saveDesign(leadId: number, design: AiDesign) {
	const row = db().prepare('SELECT site_facts, checked_at FROM leads WHERE id = ?').get(leadId) as
		| { site_facts: string; checked_at: number | null }
		| undefined;
	if (!row?.site_facts) return;
	const facts = JSON.parse(row.site_facts) as SiteFacts;
	facts.aiDesign = design;
	const { score, problems } = evaluate(facts, new Date(row.checked_at ?? Date.now()).getFullYear());
	db()
		.prepare('UPDATE leads SET site_facts = ?, score = ?, problems = ? WHERE id = ?')
		.run(JSON.stringify(facts), score, JSON.stringify(problems), leadId);
}

/** Делает письмо или сообщение живее, не меняя фактов. */
export async function rewrite(text: string, kind: 'email' | 'message'): Promise<string> {
	const out = await chat(
		[
			{
				role: 'system',
				content:
					'Ты помогаешь веб-студии писать первые письма владельцам малого бизнеса. Пишешь по-русски, просто и по-человечески, на «вы», без канцелярита и без восклицательных знаков подряд.'
			},
			{
				role: 'user',
				content:
					`Перепиши ${kind === 'email' ? 'письмо' : 'короткое сообщение для мессенджера'} живее и ${kind === 'email' ? 'немного короче' : 'не длиннее исходного'}. ` +
					'Сохрани все факты о сайте, цену, сроки, имя, контакты и подпись. Ничего не выдумывай. Верни только новый текст, без пояснений.\n\n' +
					text
			}
		],
		{ timeoutMs: 300_000 }
	);
	return out.replace(/^```\w*\n?|```$/g, '').trim();
}

// ---------- Фоновая оценка дизайна ----------

const g = globalThis as { __moneysearchAi?: { started: boolean; current: number | null; lastError: string } };
const state = (g.__moneysearchAi ??= { started: false, current: null, lastError: '' });

export const aiCurrent = () => ({ current: state.current, lastError: state.lastError });

/** Следующий сайт для ИИ: открылся, есть скриншоты, ещё не оценён, балл не ниже половины порога. */
function nextForAi(): number | undefined {
	const rows = db()
		.prepare(
			`SELECT id FROM leads WHERE site_status = 'checked' AND excluded = '' AND site_facts <> ''
				AND json_extract(site_facts, '$.aiDesign') IS NULL AND json_extract(site_facts, '$.aiFailed') IS NULL
				AND json_extract(site_facts, '$.status') IS NOT NULL
				AND json_extract(site_facts, '$.status') < 400 AND json_extract(site_facts, '$.stub') IS NULL
				AND NOT json_extract(site_facts, '$.socialOnly') AND coalesce(score, 0) >= ?
			 ORDER BY score DESC, id LIMIT 20`
		)
		.all(Math.floor(badThreshold() / 2)) as { id: number }[];
	return rows.find((r) => existsSync(shotPath(r.id, 'mobile')))?.id;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function startAiQueue() {
	if (state.started || process.env.MONEYSEARCH_NO_CHECKER) return;
	state.started = true;
	(async () => {
		for (;;) {
			const { enabled } = aiConfig();
			const id = enabled ? nextForAi() : undefined;
			if (!id || !(await aiStatus()).hasModel) {
				await sleep(30_000);
				continue;
			}
			state.current = id;
			try {
				saveDesign(id, await reviewDesign(id));
				state.lastError = '';
			} catch (e) {
				state.lastError = (e as Error).message;
				console.error('ИИ-оценка дизайна', id, state.lastError);
				// Не застреваем на одном сайте: помечаем и идём дальше. Перепроверка сайта снимет пометку.
				db().prepare("UPDATE leads SET site_facts = json_set(site_facts, '$.aiFailed', 1) WHERE id = ?").run(id);
				await sleep(10_000);
			} finally {
				state.current = null;
			}
		}
	})();
}

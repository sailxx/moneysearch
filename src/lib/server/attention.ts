import { startOfDay } from '#lib/dates.js';
import { db } from './db.js';
import type { Lead } from './leads.js';

/** Почему лид требует внимания. important — красный кружок в меню. */
export const ATTENTION = {
	overdue: { label: 'Просрочен контакт', hint: 'Дата следующего контакта прошла — свяжитесь или перенесите.', important: true },
	replied_no_step: { label: 'Ответил — нет следующего шага', hint: 'Клиент ответил, а дата следующего контакта не назначена.', important: true },
	meeting_no_date: { label: 'Встреча без даты', hint: 'Этап «Встреча», но дата не назначена.', important: true },
	contacted_no_date: { label: 'Написали — не назначено, когда напомнить', hint: 'Без даты лид легко забыть.', important: false },
	stale: { label: 'Давно без касаний', hint: 'В работе, но больше двух недель ни звонка, ни письма.', important: false },
	unreachable: { label: 'Сайт не открылся с этого ПК', hint: 'Откройте сайт сами: он может не пускать VPN. Если не открывается и у вас — отметьте «Перепроверить».', important: false },
	check_failed: { label: 'Проверка сайта не удалась', hint: 'Три попытки закончились ошибкой — посмотрите сайт вручную.', important: false }
} as const;
export type AttentionKind = keyof typeof ATTENTION;

const OPEN = "status IN ('contacted', 'replied', 'meeting')";
const NOT_CLOSED = "status NOT IN ('won', 'lost')";
const STALE_DAYS = 14;

const RULES: Record<AttentionKind, string> = {
	overdue: `${NOT_CLOSED} AND next_contact_at IS NOT NULL AND next_contact_at < :today`,
	replied_no_step: "status = 'replied' AND next_contact_at IS NULL",
	meeting_no_date: "status = 'meeting' AND next_contact_at IS NULL",
	contacted_no_date: "status = 'contacted' AND next_contact_at IS NULL",
	stale: `${OPEN} AND coalesce(last_contact_at, created_at) < :stale AND (next_contact_at IS NULL OR next_contact_at >= :today)`,
	unreachable: `${NOT_CLOSED} AND site_status = 'checked' AND problems LIKE '%"code":"unreachable"%'`,
	check_failed: `${NOT_CLOSED} AND site_status = 'error'`
};

export interface AttentionGroup {
	kind: AttentionKind;
	label: string;
	hint: string;
	important: boolean;
	leads: Lead[];
}

/** Только те параметры, что есть в запросе: node:sqlite ругается на лишние. */
const params = (at: number, sql: string) =>
	Object.fromEntries(
		Object.entries({ today: startOfDay(at), stale: at - STALE_DAYS * 86_400_000 }).filter(([k]) => sql.includes(':' + k))
	);

/** Что проверить: группы по причинам, важные сверху. Лид попадает только в первую подходящую группу. */
export function attention(at = Date.now()): AttentionGroup[] {
	const d = db();
	const seen = new Set<number>();
	const groups: AttentionGroup[] = [];
	const kinds = (Object.keys(RULES) as AttentionKind[]).sort(
		(a, b) => Number(ATTENTION[b].important) - Number(ATTENTION[a].important)
	);
	for (const kind of kinds) {
		const rows = d
			.prepare(`SELECT * FROM leads WHERE excluded = '' AND ${RULES[kind]} ORDER BY next_contact_at, updated_at DESC`)
			.all(params(at, RULES[kind])) as unknown as Lead[];
		const leads = rows.filter((l) => !seen.has(l.id));
		for (const l of leads) seen.add(l.id);
		if (leads.length) groups.push({ kind, ...ATTENTION[kind], leads });
	}
	return groups;
}

/** Сколько важного — для красного кружка в меню. Дёшево: только счётчик. */
export function importantCount(at = Date.now()): number {
	const conds = (Object.keys(RULES) as AttentionKind[]).filter((k) => ATTENTION[k].important).map((k) => `(${RULES[k]})`);
	const { n } = db()
		.prepare(`SELECT count(*) AS n FROM leads WHERE excluded = '' AND (${conds.join(' OR ')})`)
		.get(params(at, conds.join(' '))) as { n: number };
	return n;
}

export interface DealLead extends Lead {
	/** Когда лид перешёл на текущий этап (последняя смена этапа), мс. */
	stage_at: number;
}

/** Лиды по этапам со временем перехода на этап: открытые (в работе) или закрытые (договор, отказ). */
export function deals(kind: 'open' | 'closed'): DealLead[] {
	return db()
		.prepare(
			`SELECT l.*, coalesce((SELECT max(created_at) FROM activities a WHERE a.lead_id = l.id AND a.kind = 'status'), l.updated_at) AS stage_at
			 FROM leads l WHERE excluded = '' AND ${kind === 'open' ? OPEN : "status IN ('won', 'lost')"}
			 ORDER BY ${kind === 'open' ? "CASE status WHEN 'meeting' THEN 0 WHEN 'replied' THEN 1 ELSE 2 END, next_contact_at IS NULL, next_contact_at" : 'stage_at DESC'}`
		)
		.all() as unknown as DealLead[];
}

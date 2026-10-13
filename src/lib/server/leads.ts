import type { SQLInputValue } from 'node:sqlite';
import { LEAD_STATUSES, type LeadStatus, type SiteStatus, type Source } from '#lib/constants.js';
import { addActivity } from './activity.js';
import { db, now } from './db.js';
import { excludeReason } from './exclude.js';
import { normalizeEmail, normalizePhone, normalizeWebsite, phoneKey, websiteHost } from './normalize.js';

export interface Lead {
	id: number;
	name: string;
	category: string;
	city: string;
	address: string;
	phone: string;
	email: string;
	website: string;
	site_host: string;
	socials: string;
	lat: number | null;
	lon: number | null;
	source: Source;
	source_id: string | null;
	search_id: number | null;
	status: LeadStatus;
	site_status: SiteStatus;
	score: number | null;
	/** JSON-массив Problem. */
	problems: string;
	notes: string;
	created_at: number;
	updated_at: number;
	checked_at: number | null;
	site_final_url: string;
	/** JSON SiteFacts. */
	site_facts: string;
	check_error: string;
	check_attempts: number;
	check_priority: number;
	/** Причина отсева; '' — не отсеян. */
	excluded: string;
	exclude_locked: number;
	next_contact_at: number | null;
	last_contact_at: number | null;
}

export interface LeadInput {
	name: string;
	category?: string;
	city?: string;
	address?: string;
	phone?: string;
	email?: string;
	website?: string;
	socials?: string;
	lat?: number | null;
	lon?: number | null;
	source: Source;
	source_id?: string | null;
	search_id?: number | null;
	/** Подсказки для отсева из источника (теги OSM operator:type, operator). Не сохраняются. */
	operatorType?: string;
	operator?: string;
}

/** Поля, которые можно дозаполнить у уже существующего лида из нового источника. */
const FILLABLE = ['category', 'address', 'phone', 'email', 'website', 'socials'] as const;

function clean(input: LeadInput) {
	const website = normalizeWebsite(input.website);
	const phone = normalizePhone(input.phone);
	return {
		name: (input.name ?? '').trim(),
		category: (input.category ?? '').trim(),
		city: (input.city ?? '').trim(),
		address: (input.address ?? '').trim(),
		phone,
		phone_key: phoneKey(phone),
		email: normalizeEmail(input.email),
		website,
		site_host: websiteHost(website),
		socials: (input.socials ?? '').trim(),
		lat: input.lat ?? null,
		lon: input.lon ?? null,
		source: input.source,
		source_id: input.source_id ?? null,
		search_id: input.search_id ?? null
	};
}

type Clean = ReturnType<typeof clean>;

function findDuplicate(c: Clean): Lead | undefined {
	const d = db();
	if (c.source_id) {
		const hit = d
			.prepare('SELECT * FROM leads WHERE source = ? AND source_id = ?')
			.get(c.source, c.source_id) as Lead | undefined;
		if (hit) return hit;
	}
	if (c.site_host) {
		const hit = d.prepare('SELECT * FROM leads WHERE site_host = ? LIMIT 1').get(c.site_host) as
			| Lead
			| undefined;
		if (hit) return hit;
	}
	if (c.phone_key) {
		const hit = d.prepare('SELECT * FROM leads WHERE phone_key = ? LIMIT 1').get(c.phone_key) as
			| Lead
			| undefined;
		if (hit) return hit;
	}
	return d
		.prepare('SELECT * FROM leads WHERE ulower(name) = ulower(?) AND ulower(city) = ulower(?) LIMIT 1')
		.get(c.name, c.city) as Lead | undefined;
}

/** Добавляет лида или дозаполняет пустые поля у найденного дубля. */
export function upsertLead(input: LeadInput): { id: number; added: boolean } {
	const c = clean(input);
	if (!c.name) throw new Error('У бизнеса нет названия');
	const d = db();
	const t = now();
	const excluded = excludeReason({
		name: c.name,
		host: c.site_host,
		operatorType: input.operatorType,
		operator: input.operator
	});

	const dup = findDuplicate(c);
	if (dup) {
		const sets: string[] = [];
		const vals: SQLInputValue[] = [];
		for (const k of FILLABLE) {
			if (!dup[k] && c[k]) {
				sets.push(`${k} = ?`);
				vals.push(c[k]);
			}
		}
		if (!dup.phone && c.phone) sets.push('phone_key = ?'), vals.push(c.phone_key);
		if (!dup.website && c.website) {
			sets.push('site_host = ?', "site_status = 'pending'");
			vals.push(c.site_host);
		}
		if (dup.lat == null && c.lat != null) sets.push('lat = ?', 'lon = ?'), vals.push(c.lat, c.lon);
		if (!dup.excluded && !dup.exclude_locked && excluded) sets.push('excluded = ?'), vals.push(excluded);
		if (sets.length) {
			d.prepare(`UPDATE leads SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`).run(...vals, t, dup.id);
		}
		return { id: dup.id, added: false };
	}

	const r = d
		.prepare(
			`INSERT INTO leads (name, category, city, address, phone, phone_key, email, website, site_host, socials,
				lat, lon, source, source_id, search_id, site_status, excluded, problems, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`
		)
		.run(
			c.name, c.category, c.city, c.address, c.phone, c.phone_key, c.email, c.website, c.site_host, c.socials,
			c.lat, c.lon, c.source, c.source_id, c.search_id, c.website ? 'pending' : 'unknown', excluded, t, t
		);
	return { id: Number(r.lastInsertRowid), added: true };
}

/** Прогоняет отсев по лидам, о которых человек ещё не решал (после обновления правил). */
export function applyExclusions() {
	const d = db();
	const rows = d.prepare("SELECT id, name, site_host FROM leads WHERE exclude_locked = 0 AND excluded = ''").all() as {
		id: number;
		name: string;
		site_host: string;
	}[];
	const upd = d.prepare('UPDATE leads SET excluded = ? WHERE id = ?');
	d.exec('BEGIN');
	for (const r of rows) {
		const why = excludeReason({ name: r.name, host: r.site_host });
		if (why) upd.run(why, r.id);
	}
	d.exec('COMMIT');
}

/** Решение человека: отсеять (с причиной) или вернуть (''). Автоматика его больше не меняет. */
export function setExcluded(id: number, reason: string) {
	db().prepare('UPDATE leads SET excluded = ?, exclude_locked = 1, updated_at = ? WHERE id = ?').run(reason.trim(), now(), id);
}

export interface LeadFilter {
	q?: string;
	city?: string;
	category?: string;
	/** Этап или active — в работе (написал, ответил, встреча). */
	status?: string;
	site?: string; // with | without | bad | <site_status>
	search?: number;
	page?: number;
	/** Порог для site = bad. */
	threshold?: number;
	/** По умолчанию отсеянные скрыты; only — показать только их. */
	excluded?: 'only';
	sort?: 'score' | 'next' | 'recent';
}

export const ACTIVE_STATUSES: LeadStatus[] = ['contacted', 'replied', 'meeting'];
export const PAGE_SIZE = 50;

function where(f: LeadFilter) {
	const conds: string[] = [f.excluded === 'only' ? "excluded <> ''" : "excluded = ''"];
	const vals: SQLInputValue[] = [];
	if (f.q) {
		conds.push(
			"(ulower(name || ' ' || address || ' ' || phone || ' ' || website || ' ' || notes) LIKE ? ESCAPE '\\')"
		);
		const like = `%${f.q.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;
		vals.push(like);
	}
	if (f.city) conds.push('city = ?'), vals.push(f.city);
	if (f.category) conds.push('category = ?'), vals.push(f.category);
	if (f.status === 'active') conds.push(`status IN (${ACTIVE_STATUSES.map(() => '?').join(', ')})`), vals.push(...ACTIVE_STATUSES);
	else if (f.status && f.status in LEAD_STATUSES) conds.push('status = ?'), vals.push(f.status);
	if (f.site === 'with') conds.push("website <> ''");
	else if (f.site === 'without') conds.push("website = ''");
	else if (f.site === 'bad') conds.push("site_status = 'checked' AND score >= ?"), vals.push(f.threshold ?? 40);
	else if (f.site) conds.push('site_status = ?'), vals.push(f.site);
	if (f.search) conds.push('search_id = ?'), vals.push(f.search);
	return { sql: 'WHERE ' + conds.join(' AND '), vals };
}

const ORDER = {
	score: 'score IS NULL, score DESC, updated_at DESC, id DESC',
	next: 'next_contact_at IS NULL, next_contact_at, updated_at DESC',
	recent: 'updated_at DESC, id DESC'
};

export function listLeads(f: LeadFilter): { leads: Lead[]; total: number } {
	const w = where(f);
	const d = db();
	const { n } = d.prepare(`SELECT count(*) AS n FROM leads ${w.sql}`).get(...w.vals) as { n: number };
	const page = Math.max(1, f.page ?? 1);
	const leads = d
		.prepare(
			`SELECT * FROM leads ${w.sql}
			 ORDER BY ${ORDER[f.sort ?? 'score'] ?? ORDER.score}
			 LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`
		)
		.all(...w.vals) as unknown as Lead[];
	return { leads, total: n };
}

/** Все лиды по фильтру, без страниц — для выгрузки. */
export function allLeads(f: LeadFilter): Lead[] {
	const w = where(f);
	return db()
		.prepare(`SELECT * FROM leads ${w.sql} ORDER BY ${ORDER[f.sort ?? 'score'] ?? ORDER.score}`)
		.all(...w.vals) as unknown as Lead[];
}

/** Значения для выпадающих фильтров. */
export function facets() {
	const d = db();
	const col = (c: string) =>
		(d.prepare(`SELECT DISTINCT ${c} AS v FROM leads WHERE ${c} <> '' ORDER BY ${c}`).all() as { v: string }[]).map(
			(r) => r.v
		);
	return { cities: col('city'), categories: col('category') };
}

export function getLead(id: number): Lead | undefined {
	return db().prepare('SELECT * FROM leads WHERE id = ?').get(id) as Lead | undefined;
}

export interface LeadPatch {
	name?: string;
	category?: string;
	city?: string;
	address?: string;
	phone?: string;
	email?: string;
	website?: string;
	socials?: string;
	status?: LeadStatus;
	notes?: string;
	no_site?: boolean;
	/** Дата следующего контакта, мс; null — снять. */
	next_contact_at?: number | null;
}

export function updateLead(id: number, p: LeadPatch) {
	const lead = getLead(id);
	if (!lead) throw new Error('Лид не найден');
	const website = p.website !== undefined ? normalizeWebsite(p.website) : lead.website;
	const phone = p.phone !== undefined ? normalizePhone(p.phone) : lead.phone;
	let site_status = lead.site_status;
	if (website) {
		if (website !== lead.website) site_status = 'pending';
	} else if (p.no_site !== undefined) {
		site_status = p.no_site ? 'none' : 'unknown';
	} else if (lead.website) {
		site_status = 'unknown';
	}
	const status = p.status ?? lead.status;
	const d = db();
	d.exec('BEGIN');
	try {
		d.prepare(
			`UPDATE leads SET name = ?, category = ?, city = ?, address = ?, phone = ?, phone_key = ?, email = ?,
				website = ?, site_host = ?, socials = ?, status = ?, notes = ?, site_status = ?, next_contact_at = ?, updated_at = ?
			 WHERE id = ?`
		).run(
			(p.name ?? lead.name).trim() || lead.name,
			(p.category ?? lead.category).trim(),
			(p.city ?? lead.city).trim(),
			(p.address ?? lead.address).trim(),
			phone,
			phoneKey(phone),
			p.email !== undefined ? normalizeEmail(p.email) : lead.email,
			website,
			websiteHost(website),
			(p.socials ?? lead.socials).trim(),
			status,
			p.notes ?? lead.notes,
			site_status,
			p.next_contact_at !== undefined ? p.next_contact_at : lead.next_contact_at,
			now(),
			id
		);
		// Сайт сменился — старая оценка относится к другому сайту.
		if (website !== lead.website) {
			d.prepare(
				"UPDATE leads SET score = NULL, problems = '[]', site_facts = '', site_final_url = '', checked_at = NULL, check_attempts = 0, check_priority = 1 WHERE id = ?"
			).run(id);
		}
		if (status !== lead.status) {
			addActivity(id, 'status', `${LEAD_STATUSES[lead.status]} → ${LEAD_STATUSES[status]}`);
		}
		d.exec('COMMIT');
	} catch (e) {
		d.exec('ROLLBACK');
		throw e;
	}
}

export function setNextContact(id: number, at: number | null) {
	db().prepare('UPDATE leads SET next_contact_at = ?, updated_at = ? WHERE id = ?').run(at, now(), id);
}

export function deleteLead(id: number) {
	db().prepare('DELETE FROM leads WHERE id = ?').run(id);
}

export function leadStats(threshold: number) {
	return db()
		.prepare(
			`SELECT count(*) AS total,
				sum(website <> '') AS with_site,
				sum(site_status = 'pending') AS pending,
				sum(status IN ('contacted', 'replied', 'meeting')) AS in_work,
				sum(site_status = 'checked' AND score >= ?) AS bad
			 FROM leads WHERE excluded = ''`
		)
		.get(threshold) as {
		total: number;
		with_site: number | null;
		pending: number | null;
		in_work: number | null;
		bad: number | null;
	};
}

export const excludedCount = () =>
	(db().prepare("SELECT count(*) AS n FROM leads WHERE excluded <> ''").get() as { n: number }).n;

/** Лиды, с которыми пора связаться: дата контакта до конца дня `until`. */
export function dueLeads(until: number): Lead[] {
	return db()
		.prepare(
			"SELECT * FROM leads WHERE excluded = '' AND next_contact_at IS NOT NULL AND next_contact_at <= ? AND status NOT IN ('won', 'lost') ORDER BY next_contact_at, id"
		)
		.all(until) as unknown as Lead[];
}

/** Сколько лидов на каждом этапе. */
export function pipeline(): Record<LeadStatus, number> {
	const out = Object.fromEntries(Object.keys(LEAD_STATUSES).map((k) => [k, 0])) as Record<LeadStatus, number>;
	const rows = db().prepare("SELECT status, count(*) AS n FROM leads WHERE excluded = '' GROUP BY status").all() as {
		status: LeadStatus;
		n: number;
	}[];
	for (const r of rows) out[r.status] = r.n;
	return out;
}

const SORTS = ['score', 'next', 'recent'] as const;

/** Фильтр списка лидов из параметров адреса — общий для страницы и выгрузки. */
export function filterFromUrl(url: URL, threshold: number): LeadFilter & { page: number; threshold: number } {
	const p = url.searchParams;
	const sort = p.get('sort');
	return {
		q: p.get('q')?.trim() || undefined,
		city: p.get('city') || undefined,
		category: p.get('category') || undefined,
		status: p.get('status') || undefined,
		site: p.get('site') || undefined,
		search: Number(p.get('search')) || undefined,
		page: Number(p.get('page')) || 1,
		threshold,
		excluded: p.get('excluded') === 'only' ? 'only' : undefined,
		sort: SORTS.includes(sort as (typeof SORTS)[number]) ? (sort as LeadFilter['sort']) : undefined
	};
}

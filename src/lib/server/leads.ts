import type { SQLInputValue } from 'node:sqlite';
import { db, now } from './db.js';
import { normalizeEmail, normalizePhone, normalizeWebsite, phoneKey, websiteHost } from './normalize.js';
import type { LeadStatus, SiteStatus, Source } from '#lib/constants.js';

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
		if (sets.length) {
			d.prepare(`UPDATE leads SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`).run(...vals, t, dup.id);
		}
		return { id: dup.id, added: false };
	}

	const r = d
		.prepare(
			`INSERT INTO leads (name, category, city, address, phone, phone_key, email, website, site_host, socials,
				lat, lon, source, source_id, search_id, site_status, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.run(
			c.name, c.category, c.city, c.address, c.phone, c.phone_key, c.email, c.website, c.site_host, c.socials,
			c.lat, c.lon, c.source, c.source_id, c.search_id, c.website ? 'pending' : 'unknown', t, t
		);
	return { id: Number(r.lastInsertRowid), added: true };
}

export interface LeadFilter {
	q?: string;
	city?: string;
	category?: string;
	status?: string;
	site?: string; // with | without | bad | <site_status>
	search?: number;
	page?: number;
	/** Порог для site = bad. */
	threshold?: number;
}

export const PAGE_SIZE = 50;

function where(f: LeadFilter) {
	const conds: string[] = [];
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
	if (f.status) conds.push('status = ?'), vals.push(f.status);
	if (f.site === 'with') conds.push("website <> ''");
	else if (f.site === 'without') conds.push("website = ''");
	else if (f.site === 'bad') conds.push("site_status = 'checked' AND score >= ?"), vals.push(f.threshold ?? 40);
	else if (f.site) conds.push('site_status = ?'), vals.push(f.site);
	if (f.search) conds.push('search_id = ?'), vals.push(f.search);
	return { sql: conds.length ? 'WHERE ' + conds.join(' AND ') : '', vals };
}

export function listLeads(f: LeadFilter): { leads: Lead[]; total: number } {
	const w = where(f);
	const d = db();
	const { n } = d.prepare(`SELECT count(*) AS n FROM leads ${w.sql}`).get(...w.vals) as { n: number };
	const page = Math.max(1, f.page ?? 1);
	const leads = d
		.prepare(
			`SELECT * FROM leads ${w.sql}
			 ORDER BY score IS NULL, score DESC, updated_at DESC, id DESC
			 LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`
		)
		.all(...w.vals) as unknown as Lead[];
	return { leads, total: n };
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
	db()
		.prepare(
			`UPDATE leads SET name = ?, category = ?, city = ?, address = ?, phone = ?, phone_key = ?, email = ?,
				website = ?, site_host = ?, socials = ?, status = ?, notes = ?, site_status = ?, updated_at = ?
			 WHERE id = ?`
		)
		.run(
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
			p.status ?? lead.status,
			p.notes ?? lead.notes,
			site_status,
			now(),
			id
		);
	// Сайт сменился — старая оценка относится к другому сайту.
	if (website !== lead.website) {
		db()
			.prepare(
				"UPDATE leads SET score = NULL, problems = '[]', site_facts = '', site_final_url = '', checked_at = NULL, check_attempts = 0, check_priority = 1 WHERE id = ?"
			)
			.run(id);
	}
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
				sum(status <> 'new') AS in_work,
				sum(site_status = 'checked' AND score >= ?) AS bad
			 FROM leads`
		)
		.get(threshold) as {
		total: number;
		with_site: number | null;
		pending: number | null;
		in_work: number | null;
		bad: number | null;
	};
}

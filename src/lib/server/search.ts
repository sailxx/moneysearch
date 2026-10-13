import { categoryById } from '#lib/categories.js';
import { db, now } from './db.js';
import { upsertLead } from './leads.js';
import { buildOverpassQuery, geocodeCity, osmToLead, runOverpass } from './sources/osm.js';

export interface Search {
	id: number;
	source: string;
	city: string;
	category: string | null;
	query: string | null;
	status: 'queued' | 'running' | 'done' | 'error';
	found: number;
	added: number;
	error: string | null;
	created_at: number;
	finished_at: number | null;
}

/** Поиски идут по одному: Overpass и Nominatim не любят параллельных запросов. */
let chain: Promise<void> = Promise.resolve();

export function startSearch(p: { city: string; category?: string; query?: string }): number {
	const r = db()
		.prepare('INSERT INTO searches (source, city, category, query, created_at) VALUES (?, ?, ?, ?, ?)')
		.run('osm', p.city.trim(), p.category || null, p.query?.trim() || null, now());
	const id = Number(r.lastInsertRowid);
	chain = chain.then(() => runSearch(id));
	return id;
}

export function listSearches(limit = 20): Search[] {
	return db().prepare('SELECT * FROM searches ORDER BY id DESC LIMIT ?').all(limit) as unknown as Search[];
}

export function deleteSearch(id: number) {
	db().prepare("DELETE FROM searches WHERE id = ? AND status NOT IN ('queued', 'running')").run(id);
}

async function runSearch(id: number) {
	const d = db();
	const s = d.prepare('SELECT * FROM searches WHERE id = ?').get(id) as Search | undefined;
	if (!s) return;
	d.prepare("UPDATE searches SET status = 'running' WHERE id = ?").run(id);
	try {
		const cat = s.category ? categoryById(s.category) : undefined;
		const area = await geocodeCity(s.city);
		const elements = await runOverpass(buildOverpassQuery(area, cat?.osm ?? [], s.query ?? ''));
		const label = cat?.label ?? s.query ?? '';

		let found = 0;
		let added = 0;
		d.exec('BEGIN');
		try {
			for (const el of elements) {
				const lead = osmToLead(el, label, area.name, id);
				if (!lead) continue;
				found++;
				if (upsertLead(lead).added) added++;
			}
			d.exec('COMMIT');
		} catch (e) {
			d.exec('ROLLBACK');
			throw e;
		}
		d.prepare("UPDATE searches SET status = 'done', found = ?, added = ?, finished_at = ? WHERE id = ?").run(
			found,
			added,
			now(),
			id
		);
	} catch (e) {
		d.prepare("UPDATE searches SET status = 'error', error = ?, finished_at = ? WHERE id = ?").run(
			(e as Error).message,
			now(),
			id
		);
	}
}

/** После перезапуска сервера незавершённые поиски уже не продолжатся. */
export function failInterruptedSearches() {
	db()
		.prepare(
			"UPDATE searches SET status = 'error', error = 'Прервано перезапуском сервера', finished_at = ? WHERE status IN ('queued', 'running')"
		)
		.run(now());
}

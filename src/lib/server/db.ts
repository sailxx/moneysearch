import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/** Миграции по порядку; номер последней применённой хранится в PRAGMA user_version. */
const MIGRATIONS = [
	`
	CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

	CREATE TABLE sessions (
		id TEXT PRIMARY KEY,
		email TEXT NOT NULL,
		expires_at INTEGER NOT NULL
	);

	CREATE TABLE geocache (
		query TEXT PRIMARY KEY,
		data TEXT NOT NULL,
		created_at INTEGER NOT NULL
	);

	CREATE TABLE searches (
		id INTEGER PRIMARY KEY,
		source TEXT NOT NULL,
		city TEXT NOT NULL,
		category TEXT,
		query TEXT,
		status TEXT NOT NULL DEFAULT 'queued',
		found INTEGER NOT NULL DEFAULT 0,
		added INTEGER NOT NULL DEFAULT 0,
		error TEXT,
		created_at INTEGER NOT NULL,
		finished_at INTEGER
	);

	CREATE TABLE leads (
		id INTEGER PRIMARY KEY,
		name TEXT NOT NULL,
		category TEXT NOT NULL DEFAULT '',
		city TEXT NOT NULL DEFAULT '',
		address TEXT NOT NULL DEFAULT '',
		phone TEXT NOT NULL DEFAULT '',
		phone_key TEXT NOT NULL DEFAULT '',
		email TEXT NOT NULL DEFAULT '',
		website TEXT NOT NULL DEFAULT '',
		site_host TEXT NOT NULL DEFAULT '',
		socials TEXT NOT NULL DEFAULT '',
		lat REAL,
		lon REAL,
		source TEXT NOT NULL,
		source_id TEXT,
		search_id INTEGER REFERENCES searches(id) ON DELETE SET NULL,
		status TEXT NOT NULL DEFAULT 'new',
		site_status TEXT NOT NULL DEFAULT 'unknown',
		score INTEGER,
		problems TEXT NOT NULL DEFAULT '',
		notes TEXT NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL,
		UNIQUE (source, source_id)
	);
	CREATE INDEX leads_phone ON leads(phone_key) WHERE phone_key <> '';
	CREATE INDEX leads_host ON leads(site_host) WHERE site_host <> '';
	CREATE INDEX leads_city ON leads(city);
	CREATE INDEX leads_status ON leads(status);
	CREATE INDEX leads_search ON leads(search_id);
	`,
	`
	ALTER TABLE leads ADD COLUMN checked_at INTEGER;
	ALTER TABLE leads ADD COLUMN site_final_url TEXT NOT NULL DEFAULT '';
	ALTER TABLE leads ADD COLUMN site_facts TEXT NOT NULL DEFAULT '';
	ALTER TABLE leads ADD COLUMN check_error TEXT NOT NULL DEFAULT '';
	ALTER TABLE leads ADD COLUMN check_attempts INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE leads ADD COLUMN check_priority INTEGER NOT NULL DEFAULT 0;
	UPDATE leads SET problems = '[]' WHERE problems = '';
	CREATE INDEX leads_queue ON leads(site_status, check_priority DESC, id);
	CREATE INDEX leads_score ON leads(score);
	`,
	`
	-- Отсев: причина ('' — не отсеян); exclude_locked = 1 — решил человек, автоматика не трогает.
	ALTER TABLE leads ADD COLUMN excluded TEXT NOT NULL DEFAULT '';
	ALTER TABLE leads ADD COLUMN exclude_locked INTEGER NOT NULL DEFAULT 0;
	-- CRM: когда связаться в следующий раз и когда связывались в последний.
	ALTER TABLE leads ADD COLUMN next_contact_at INTEGER;
	ALTER TABLE leads ADD COLUMN last_contact_at INTEGER;
	CREATE INDEX leads_next_contact ON leads(next_contact_at) WHERE next_contact_at IS NOT NULL;

	CREATE TABLE activities (
		id INTEGER PRIMARY KEY,
		lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
		kind TEXT NOT NULL,
		text TEXT NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL
	);
	CREATE INDEX activities_lead ON activities(lead_id, created_at DESC);
	`
];

let instance: DatabaseSync | null = null;

export function migrate(db: DatabaseSync) {
	const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
	for (let v = user_version; v < MIGRATIONS.length; v++) {
		db.exec('BEGIN');
		try {
			db.exec(MIGRATIONS[v]);
			db.exec(`PRAGMA user_version = ${v + 1}`);
			db.exec('COMMIT');
		} catch (e) {
			db.exec('ROLLBACK');
			throw e;
		}
	}
}

const dbFile = () => resolve(process.env.MONEYSEARCH_DB ?? 'data/moneysearch.db');

/** Папка с базой; рядом лежат скриншоты сайтов. */
export const dataDir = () => dirname(dbFile());

/** Общая база. Путь — MONEYSEARCH_DB или data/moneysearch.db в папке проекта. */
export function db(): DatabaseSync {
	if (!instance) {
		mkdirSync(dataDir(), { recursive: true });
		instance = open(dbFile());
	}
	return instance;
}

export function open(file: string): DatabaseSync {
	const d = new DatabaseSync(file);
	d.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
	// Встроенные lower() и LIKE в SQLite не понимают кириллицу.
	d.function('ulower', { deterministic: true }, (s) => (typeof s === 'string' ? s.toLowerCase() : s));
	migrate(d);
	return d;
}

/** Для тестов: подменить базу на временную. */
export function useDb(d: DatabaseSync) {
	instance = d;
}

export const now = () => Date.now();

import { db } from './db.js';

/** Настройки, которые вводятся на странице «Настройки». */
export const SETTING_KEYS = [
	'google_client_id',
	'google_client_secret',
	'allowed_email',
	'public_url'
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export function getSetting(key: SettingKey): string {
	const row = db().prepare('SELECT value FROM settings WHERE key = ?').get(key) as
		| { value: string }
		| undefined;
	return row?.value ?? '';
}

export function getSettings(): Record<SettingKey, string> {
	const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, ''])) as Record<SettingKey, string>;
	const rows = db().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
	for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
	return out;
}

export function setSetting(key: SettingKey, value: string) {
	db()
		.prepare(
			'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
		)
		.run(key, value.trim());
}

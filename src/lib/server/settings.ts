import { DEFAULT_BAD_THRESHOLD } from '#lib/constants.js';
import { db } from './db.js';

/** Настройки, которые вводятся на странице «Настройки». */
export const SETTING_KEYS = [
	'google_client_id',
	'google_client_secret',
	'allowed_email',
	'public_url',
	'pagespeed_key',
	'bad_threshold',
	'checker_paused',
	'studio_name',
	'studio_site',
	'sender_name',
	'sender_contacts',
	'offer',
	'tpl_subject',
	'tpl_email',
	'tpl_message',
	'tpl_call',
	'sheets_url',
	'sheets_secret',
	'sheets_synced_at',
	'sheets_auto',
	'ai_url',
	'ai_model',
	'ai_enabled'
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

/** Порог «плохого» сайта из настроек. */
export function badThreshold(): number {
	const n = Number(getSetting('bad_threshold'));
	return Number.isFinite(n) && n > 0 && n <= 100 ? n : DEFAULT_BAD_THRESHOLD;
}

export function setSetting(key: SettingKey, value: string) {
	db()
		.prepare(
			'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
		)
		.run(key, value.trim());
}

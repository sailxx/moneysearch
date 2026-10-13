import { ACTIVITY_KINDS, CONTACT_KINDS, type ActivityKind } from '#lib/constants.js';
import { db, now } from './db.js';

export interface Activity {
	id: number;
	lead_id: number;
	kind: ActivityKind;
	text: string;
	created_at: number;
}

export function addActivity(leadId: number, kind: ActivityKind, text: string, at = now()) {
	if (!(kind in ACTIVITY_KINDS)) throw new Error('Неизвестный вид касания');
	const d = db();
	d.prepare('INSERT INTO activities (lead_id, kind, text, created_at) VALUES (?, ?, ?, ?)').run(leadId, kind, text.trim(), at);
	if (CONTACT_KINDS.includes(kind)) {
		d.prepare('UPDATE leads SET last_contact_at = max(coalesce(last_contact_at, 0), ?), updated_at = ? WHERE id = ?').run(
			at,
			now(),
			leadId
		);
	}
}

export function listActivities(leadId: number): Activity[] {
	return db()
		.prepare('SELECT * FROM activities WHERE lead_id = ? ORDER BY created_at DESC, id DESC')
		.all(leadId) as unknown as Activity[];
}

export function deleteActivity(leadId: number, id: number) {
	db().prepare('DELETE FROM activities WHERE id = ? AND lead_id = ?').run(id, leadId);
}

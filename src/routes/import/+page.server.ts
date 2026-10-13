import { fail, redirect } from '@sveltejs/kit';
import { csvToLeads } from '#lib/server/csv.js';
import { db } from '#lib/server/db.js';
import { upsertLead } from '#lib/server/leads.js';
import type { Actions } from './$types';

export const actions: Actions = {
	manual: async ({ request }) => {
		const f = await request.formData();
		const s = (k: string) => String(f.get(k) ?? '');
		if (!s('name').trim()) return fail(400, { manualError: 'Укажите название' });
		const { id, added } = upsertLead({
			name: s('name'),
			city: s('city'),
			category: s('category'),
			address: s('address'),
			phone: s('phone'),
			email: s('email'),
			website: s('website'),
			source: 'manual'
		});
		redirect(303, `/leads/${id}${added ? '' : '?duplicate=1'}`);
	},

	csv: async ({ request }) => {
		const f = await request.formData();
		const file = f.get('file');
		let text = String(f.get('text') ?? '');
		if (file instanceof File && file.size) {
			if (file.size > 20 * 1024 * 1024) return fail(400, { csvError: 'Файл больше 20 МБ' });
			const buf = new Uint8Array(await file.arrayBuffer());
			text = new TextDecoder('utf-8').decode(buf);
			// Excel в России часто сохраняет CSV в Windows-1251.
			if (text.includes('�')) text = new TextDecoder('windows-1251').decode(buf);
		}
		if (!text.trim()) return fail(400, { csvError: 'Выберите файл или вставьте таблицу' });

		let parsed;
		try {
			parsed = csvToLeads(text, { city: String(f.get('city') ?? ''), category: String(f.get('category') ?? '') });
		} catch (e) {
			return fail(400, { csvError: (e as Error).message });
		}

		let added = 0;
		const d = db();
		d.exec('BEGIN');
		try {
			for (const lead of parsed.leads) if (upsertLead(lead).added) added++;
			d.exec('COMMIT');
		} catch (e) {
			d.exec('ROLLBACK');
			return fail(400, { csvError: (e as Error).message });
		}
		return { imported: { rows: parsed.leads.length, added, columns: Object.keys(parsed.columns) } };
	}
};

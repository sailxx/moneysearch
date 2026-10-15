import { fail } from '@sveltejs/kit';
import { LEAD_STATUSES, type LeadStatus } from '#lib/constants.js';
import { parseDay } from '#lib/dates.js';
import { parseProblems, requeue } from '#lib/server/check/worker.js';
import {
	excludedCount,
	facets,
	filterFromUrl,
	getLead,
	leadStats,
	listLeads,
	PAGE_SIZE,
	setExcluded,
	setNextContact,
	updateLead
} from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const filter = filterFromUrl(url, badThreshold());
	const { leads, total } = listLeads(filter);
	return {
		leads: leads.map((l) => ({ ...l, problems: parseProblems(l.problems).slice(0, 3), site_facts: '' })),
		total,
		filter,
		facets: facets(),
		stats: leadStats(filter.threshold),
		excludedCount: excludedCount(),
		pageSize: PAGE_SIZE
	};
};

export const actions: Actions = {
	/** Действие над выбранными лидами: этап, дата контакта, перепроверка, отсев. */
	bulk: async ({ request }) => {
		const f = await request.formData();
		const ids = [...new Set(f.getAll('id').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 500);
		if (!ids.length) return fail(400, { bulkError: 'Ничего не выбрано' });
		const op = String(f.get('op') ?? '');
		const status = String(f.get('status') ?? '');
		const next = String(f.get('next_contact') ?? '');
		if (op === 'status' && !(status in LEAD_STATUSES)) return fail(400, { bulkError: 'Выберите этап' });
		if (op === 'next' && !next) return fail(400, { bulkError: 'Выберите дату' });
		if (!['status', 'next', 'recheck', 'exclude', 'include'].includes(op)) return fail(400, { bulkError: 'Неизвестное действие' });

		let n = 0;
		for (const id of ids) {
			const lead = getLead(id);
			if (!lead) continue;
			if (op === 'status') {
				if (lead.status !== status) updateLead(id, { status: status as LeadStatus });
			} else if (op === 'next') setNextContact(id, parseDay(next));
			else if (op === 'recheck') requeue(id);
			else if (op === 'exclude') setExcluded(id, 'отсеян вручную');
			else setExcluded(id, '');
			n++;
		}
		return { bulkDone: n };
	}
};

import { existsSync } from 'node:fs';
import { error, fail, redirect } from '@sveltejs/kit';
import { LEAD_STATUSES, type LeadStatus } from '#lib/constants.js';
import { shotPath } from '#lib/server/check/browser.js';
import type { SiteFacts } from '#lib/server/check/evaluate.js';
import { parseProblems, removeShots, requeue } from '#lib/server/check/worker.js';
import { deleteLead, getLead, updateLead } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const lead = getLead(Number(params.id));
	if (!lead) error(404, 'Лид не найден');
	const facts: SiteFacts | null = lead.site_facts ? JSON.parse(lead.site_facts) : null;
	return {
		lead: { ...lead, site_facts: '', problems: '' },
		problems: parseProblems(lead.problems),
		facts,
		threshold: badThreshold(),
		shots: {
			mobile: existsSync(shotPath(lead.id, 'mobile')),
			desktop: existsSync(shotPath(lead.id, 'desktop'))
		}
	};
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const f = await request.formData();
		const s = (k: string) => String(f.get(k) ?? '');
		const status = s('status');
		if (!(status in LEAD_STATUSES)) return fail(400, { error: 'Неизвестный этап' });
		if (!s('name').trim()) return fail(400, { error: 'Название не может быть пустым' });
		const id = Number(params.id);
		const before = getLead(id)?.website;
		updateLead(id, {
			name: s('name'),
			category: s('category'),
			city: s('city'),
			address: s('address'),
			phone: s('phone'),
			email: s('email'),
			website: s('website'),
			socials: s('socials'),
			status: status as LeadStatus,
			notes: s('notes'),
			no_site: f.get('no_site') === 'on'
		});
		if (getLead(id)?.website !== before) removeShots(id);
		return { saved: true };
	},
	recheck: ({ params }) => {
		requeue(Number(params.id));
		return { requeued: true };
	},
	delete: ({ params }) => {
		const id = Number(params.id);
		deleteLead(id);
		removeShots(id);
		redirect(303, '/leads');
	}
};

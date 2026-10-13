import { error, fail, redirect } from '@sveltejs/kit';
import { LEAD_STATUSES, type LeadStatus } from '#lib/constants.js';
import { deleteLead, getLead, updateLead } from '#lib/server/leads.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const lead = getLead(Number(params.id));
	if (!lead) error(404, 'Лид не найден');
	return { lead };
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const f = await request.formData();
		const s = (k: string) => String(f.get(k) ?? '');
		const status = s('status');
		if (!(status in LEAD_STATUSES)) return fail(400, { error: 'Неизвестный этап' });
		if (!s('name').trim()) return fail(400, { error: 'Название не может быть пустым' });
		updateLead(Number(params.id), {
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
		return { saved: true };
	},
	delete: ({ params }) => {
		deleteLead(Number(params.id));
		redirect(303, '/leads');
	}
};

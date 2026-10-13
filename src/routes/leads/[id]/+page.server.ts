import { existsSync } from 'node:fs';
import { error, fail, redirect } from '@sveltejs/kit';
import { ACTIVITY_KINDS, LEAD_STATUSES, type ActivityKind, type LeadStatus } from '#lib/constants.js';
import { addDays, parseDay } from '#lib/dates.js';
import { addActivity, deleteActivity, listActivities } from '#lib/server/activity.js';
import { aiStatus, reviewDesign, saveDesign } from '#lib/server/ai.js';
import { shotPath } from '#lib/server/check/browser.js';
import type { SiteFacts } from '#lib/server/check/evaluate.js';
import { parseProblems, removeShots, requeue } from '#lib/server/check/worker.js';
import { deleteLead, getLead, setExcluded, setNextContact, updateLead } from '#lib/server/leads.js';
import { outreachTexts, studio } from '#lib/server/outreach/index.js';
import { badThreshold } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const lead = getLead(Number(params.id));
	if (!lead) error(404, 'Лид не найден');
	const facts: SiteFacts | null = lead.site_facts ? JSON.parse(lead.site_facts) : null;
	const problems = parseProblems(lead.problems);
	const st = studio();
	return {
		texts: outreachTexts(lead, problems),
		aiReady: (await aiStatus()).hasModel,
		studioReady: Boolean(st.studio_name && st.sender_name),
		auditUrl: lead.site_status === 'checked' ? `/leads/${lead.id}/audit` : null,
		lead: { ...lead, site_facts: '', problems: '' },
		problems,
		facts,
		activities: listActivities(lead.id),
		threshold: badThreshold(),
		shots: {
			mobile: existsSync(shotPath(lead.id, 'mobile')),
			desktop: existsSync(shotPath(lead.id, 'desktop'))
		}
	};
};

const id = (params: { id: string }) => Number(params.id);

export const actions: Actions = {
	save: async ({ params, request }) => {
		const f = await request.formData();
		const s = (k: string) => String(f.get(k) ?? '');
		const status = s('status');
		if (!(status in LEAD_STATUSES)) return fail(400, { error: 'Неизвестный этап' });
		if (!s('name').trim()) return fail(400, { error: 'Название не может быть пустым' });
		const before = getLead(id(params))?.website;
		updateLead(id(params), {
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
			no_site: f.get('no_site') === 'on',
			next_contact_at: parseDay(s('next_contact'))
		});
		if (getLead(id(params))?.website !== before) removeShots(id(params));
		return { saved: true };
	},

	/** Записать касание; заодно можно сменить этап и назначить следующий контакт. */
	touch: async ({ params, request }) => {
		const f = await request.formData();
		const kind = String(f.get('kind') ?? '') as ActivityKind;
		const text = String(f.get('text') ?? '').trim();
		if (!(kind in ACTIVITY_KINDS) || kind === 'status') return fail(400, { touchError: 'Выберите, что было' });
		if (kind === 'note' && !text) return fail(400, { touchError: 'Напишите заметку' });
		const lead = getLead(id(params));
		if (!lead) error(404);

		addActivity(lead.id, kind, text);
		const status = String(f.get('status') ?? '');
		if (status && status !== lead.status && status in LEAD_STATUSES) {
			updateLead(lead.id, { status: status as LeadStatus });
		}
		const next = String(f.get('next_contact') ?? '');
		if (next) setNextContact(lead.id, parseDay(next));
		return { touched: true };
	},

	/** Отправил письмо / сообщение / позвонил по шаблону. */
	sent: async ({ params, request }) => {
		const f = await request.formData();
		const kind = String(f.get('kind') ?? '') as ActivityKind;
		if (!['email', 'message', 'call'].includes(kind)) return fail(400, { touchError: 'Неизвестный вид касания' });
		const lead = getLead(id(params));
		if (!lead) error(404);
		addActivity(lead.id, kind, String(f.get('text') ?? ''));
		if (lead.status === 'new') updateLead(lead.id, { status: 'contacted' });
		if (!lead.next_contact_at || lead.next_contact_at < addDays(0)) setNextContact(lead.id, addDays(3));
		return { touched: true };
	},

	deleteActivity: async ({ params, request }) => {
		deleteActivity(id(params), Number((await request.formData()).get('activity')));
	},

	clearNext: ({ params }) => setNextContact(id(params), null),

	exclude: async ({ params, request }) => {
		const reason = String((await request.formData()).get('reason') ?? '').trim();
		setExcluded(id(params), reason || 'отсеян вручную');
	},

	include: ({ params }) => setExcluded(id(params), ''),

	/** Оценить дизайн локальным ИИ сейчас (1–2 минуты на ноутбуке). */
	aiReview: async ({ params }) => {
		try {
			saveDesign(id(params), await reviewDesign(id(params)));
			return { aiDone: true };
		} catch (e) {
			return fail(400, { aiError: (e as Error).message });
		}
	},

	recheck: ({ params }) => {
		requeue(id(params));
		return { requeued: true };
	},

	delete: ({ params }) => {
		deleteLead(id(params));
		removeShots(id(params));
		redirect(303, '/leads');
	}
};

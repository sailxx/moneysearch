import { attention, deals } from '#lib/server/attention.js';
import { parseProblems, requeue } from '#lib/server/check/worker.js';
import type { Lead } from '#lib/server/leads.js';
import type { Actions, PageServerLoad } from './$types';

const TABS = ['check', 'open', 'closed'] as const;
type Tab = (typeof TABS)[number];

const brief = <T extends Lead>(l: T) => ({ ...l, problems: parseProblems(l.problems).slice(0, 2), site_facts: '' });

export const load: PageServerLoad = ({ url }) => {
	const t = url.searchParams.get('tab');
	const tab: Tab = TABS.includes(t as Tab) ? (t as Tab) : 'check';
	const groups = attention();
	const open = deals('open');
	const closed = deals('closed');
	return {
		tab,
		groups: groups.map((g) => ({ ...g, leads: g.leads.map(brief) })),
		open: open.map(brief),
		closed: closed.map(brief),
		counts: {
			check: groups.reduce((s, g) => s + g.leads.length, 0),
			important: groups.filter((g) => g.important).reduce((s, g) => s + g.leads.length, 0),
			open: open.length,
			won: closed.filter((l) => l.status === 'won').length,
			lost: closed.filter((l) => l.status === 'lost').length
		}
	};
};

export const actions: Actions = {
	/** Сайт из «не открылся» — снова в очередь проверки. */
	recheck: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		if (id > 0) requeue(id);
		return { requeued: id };
	}
};

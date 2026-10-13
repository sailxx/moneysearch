import { parseProblems } from '#lib/server/check/worker.js';
import { facets, listLeads, PAGE_SIZE } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const p = url.searchParams;
	const filter = {
		q: p.get('q')?.trim() || undefined,
		city: p.get('city') || undefined,
		category: p.get('category') || undefined,
		status: p.get('status') || undefined,
		site: p.get('site') || undefined,
		search: Number(p.get('search')) || undefined,
		page: Number(p.get('page')) || 1,
		threshold: badThreshold()
	};
	const { leads, total } = listLeads(filter);
	return {
		leads: leads.map((l) => ({ ...l, problems: parseProblems(l.problems).slice(0, 3), site_facts: '' })),
		total,
		filter,
		facets: facets(),
		pageSize: PAGE_SIZE
	};
};

import { parseProblems } from '#lib/server/check/worker.js';
import { excludedCount, facets, listLeads, PAGE_SIZE, type LeadFilter } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { PageServerLoad } from './$types';

const SORTS = ['score', 'next', 'recent'] as const;

export const load: PageServerLoad = ({ url }) => {
	const p = url.searchParams;
	const sort = p.get('sort');
	const filter = {
		q: p.get('q')?.trim() || undefined,
		city: p.get('city') || undefined,
		category: p.get('category') || undefined,
		status: p.get('status') || undefined,
		site: p.get('site') || undefined,
		search: Number(p.get('search')) || undefined,
		page: Number(p.get('page')) || 1,
		threshold: badThreshold(),
		excluded: p.get('excluded') === 'only' ? 'only' : undefined,
		sort: SORTS.includes(sort as (typeof SORTS)[number]) ? (sort as LeadFilter['sort']) : undefined
	} satisfies LeadFilter;
	const { leads, total } = listLeads(filter);
	return {
		leads: leads.map((l) => ({ ...l, problems: parseProblems(l.problems).slice(0, 3), site_facts: '' })),
		total,
		filter,
		facets: facets(),
		excludedCount: excludedCount(),
		pageSize: PAGE_SIZE
	};
};

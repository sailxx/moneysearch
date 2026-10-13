import { parseProblems } from '#lib/server/check/worker.js';
import { excludedCount, facets, filterFromUrl, listLeads, PAGE_SIZE } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const filter = filterFromUrl(url, badThreshold());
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

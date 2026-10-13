import { facets, listLeads, PAGE_SIZE } from '#lib/server/leads.js';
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
		page: Number(p.get('page')) || 1
	};
	return { ...listLeads(filter), filter, facets: facets(), pageSize: PAGE_SIZE };
};

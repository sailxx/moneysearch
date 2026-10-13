import { endOfDay } from '#lib/dates.js';
import { parseProblems } from '#lib/server/check/worker.js';
import { dueLeads, listLeads, pipeline } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { PageServerLoad } from './$types';

const brief = <T extends { problems: string }>(l: T) => ({ ...l, problems: parseProblems(l.problems).slice(0, 2), site_facts: '' });

export const load: PageServerLoad = () => {
	const threshold = badThreshold();
	// Новые лиды с плохим сайтом, с которыми ещё не связывались, — кому написать первым.
	const fresh = listLeads({ status: 'new', site: 'bad', threshold }).leads.filter((l) => l.next_contact_at === null).slice(0, 10);
	return {
		due: dueLeads(endOfDay()).map(brief),
		fresh: fresh.map(brief),
		pipeline: pipeline(),
		threshold
	};
};

import { endOfDay } from '#lib/dates.js';
import { importantCount } from '#lib/server/attention.js';
import { dueLeads } from '#lib/server/leads.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	user: locals.user,
	due: locals.user ? dueLeads(endOfDay()).length : 0,
	important: locals.user ? importantCount() : 0
});

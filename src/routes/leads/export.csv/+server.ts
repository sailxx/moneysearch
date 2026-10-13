import { exportCsv } from '#lib/server/export.js';
import { allLeads, filterFromUrl } from '#lib/server/leads.js';
import { badThreshold } from '#lib/server/settings.js';
import type { RequestHandler } from './$types';

/** CSV для Excel с теми же фильтрами, что в списке лидов. */
export const GET: RequestHandler = ({ url }) => {
	const csv = exportCsv(allLeads(filterFromUrl(url, badThreshold())));
	const date = new Date().toISOString().slice(0, 10);
	return new Response(csv, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="moneysearch-${date}.csv"`
		}
	});
};

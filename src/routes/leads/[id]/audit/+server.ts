import { error } from '@sveltejs/kit';
import type { SiteFacts } from '#lib/server/check/evaluate.js';
import { parseProblems } from '#lib/server/check/worker.js';
import { getLead } from '#lib/server/leads.js';
import { auditHtml } from '#lib/server/outreach/audit.js';
import { studio } from '#lib/server/outreach/index.js';
import type { RequestHandler } from './$types';

/** Разбор сайта для клиента — страница для просмотра и печати. */
export const GET: RequestHandler = ({ params }) => {
	const lead = getLead(Number(params.id));
	if (!lead || lead.site_status !== 'checked') error(404, 'Сайт ещё не проверен');
	const facts: SiteFacts | null = lead.site_facts ? JSON.parse(lead.site_facts) : null;
	const html = auditHtml(lead, parseProblems(lead.problems), facts, studio(), false);
	return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};

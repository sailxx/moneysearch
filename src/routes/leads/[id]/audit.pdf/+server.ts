import { error } from '@sveltejs/kit';
import { renderPdf } from '#lib/server/check/browser.js';
import type { SiteFacts } from '#lib/server/check/evaluate.js';
import { parseProblems } from '#lib/server/check/worker.js';
import { getLead } from '#lib/server/leads.js';
import { auditHtml } from '#lib/server/outreach/audit.js';
import { studio } from '#lib/server/outreach/index.js';
import type { RequestHandler } from './$types';

/** Тот же разбор в PDF — чтобы отправить клиенту. */
export const GET: RequestHandler = async ({ params }) => {
	const lead = getLead(Number(params.id));
	if (!lead || lead.site_status !== 'checked') error(404, 'Сайт ещё не проверен');
	const facts: SiteFacts | null = lead.site_facts ? JSON.parse(lead.site_facts) : null;
	const pdf = await renderPdf(auditHtml(lead, parseProblems(lead.problems), facts, studio(), true));
	const host = lead.site_host || `lead-${lead.id}`;
	return new Response(new Uint8Array(pdf), {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `attachment; filename="audit-${host.replace(/[^a-z0-9.-]/gi, '_')}.pdf"`
		}
	});
};

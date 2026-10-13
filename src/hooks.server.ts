import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { getSession, isLocalRequest, SESSION_COOKIE, tailscaleUser } from '#lib/server/auth.js';
import { startAiQueue } from '#lib/server/ai.js';
import { startChecker } from '#lib/server/check/worker.js';
import { startSheetsSync } from '#lib/server/export.js';
import { applyExclusions } from '#lib/server/leads.js';
import { failInterruptedSearches } from '#lib/server/search.js';

failInterruptedSearches();
applyExclusions();
startChecker();
startAiQueue();
startSheetsSync();

const PUBLIC = ['/login', '/auth/'];

export const handle: Handle = async ({ event, resolve }) => {
	const sid = event.cookies.get(SESSION_COOKIE);
	const session = sid ? getSession(sid) : null;
	const tailnet = session ? null : tailscaleUser(event);
	event.locals.user = session
		? { email: session.email, local: false }
		: tailnet
			? { email: tailnet, local: false }
			: isLocalRequest(event)
				? { email: '', local: true }
				: null;

	const path = event.url.pathname;
	if (!event.locals.user && !PUBLIC.some((p) => path === p || path.startsWith(p))) {
		if (event.request.method !== 'GET') return new Response('Нужно войти', { status: 401 });
		redirect(303, '/login');
	}
	return resolve(event);
};

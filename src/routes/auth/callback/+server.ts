import { redirect } from '@sveltejs/kit';
import { createSession, googleEmail, isAllowed, SESSION_COOKIE, sessionCookieOptions } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	const { url, cookies } = event;
	const expected = cookies.get('ms_oauth_state');
	cookies.delete('ms_oauth_state', { path: '/auth' });

	const code = url.searchParams.get('code');
	if (!code || !expected || url.searchParams.get('state') !== expected) redirect(303, '/login?error=state');

	let email: string;
	try {
		email = await googleEmail(event, code);
	} catch (e) {
		console.error('Google OAuth:', (e as Error).message);
		redirect(303, '/login?error=google');
	}
	if (!isAllowed(email)) redirect(303, '/login?error=denied');

	cookies.set(SESSION_COOKIE, createSession(email), sessionCookieOptions(event));
	redirect(303, '/');
};

import { redirect } from '@sveltejs/kit';
import { deleteSession, SESSION_COOKIE } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	const sid = cookies.get(SESSION_COOKIE);
	if (sid) deleteSession(sid);
	cookies.delete(SESSION_COOKIE, { path: '/' });
	redirect(303, '/login');
};

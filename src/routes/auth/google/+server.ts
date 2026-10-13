import { randomBytes } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import { googleAuthUrl, googleReady } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) => {
	if (!googleReady()) redirect(303, '/login');
	const state = randomBytes(16).toString('base64url');
	event.cookies.set('ms_oauth_state', state, {
		path: '/auth',
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:',
		maxAge: 600
	});
	redirect(303, googleAuthUrl(event, state));
};

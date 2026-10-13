import { redirect } from '@sveltejs/kit';
import { googleReady } from '#lib/server/auth.js';
import type { PageServerLoad } from './$types';

const ERRORS: Record<string, string> = {
	state: 'Вход устарел или открыт в другой вкладке — попробуйте ещё раз.',
	denied: 'Этой почте вход не разрешён.',
	google: 'Google не подтвердил вход — попробуйте ещё раз.'
};

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, '/');
	const code = url.searchParams.get('error') ?? '';
	return { ready: googleReady(), error: ERRORS[code] ?? '' };
};

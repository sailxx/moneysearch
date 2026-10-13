import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { error } from '@sveltejs/kit';
import { shotsDir } from '#lib/server/check/browser.js';
import type { RequestHandler } from './$types';

/** Скриншоты сайтов. Доступ закрыт так же, как ко всему сервису (см. hooks.server.ts). */
export const GET: RequestHandler = async ({ params }) => {
	if (!/^\d+-(mobile|desktop)\.jpg$/.test(params.file)) error(404);
	try {
		const body = await readFile(join(shotsDir(), params.file));
		return new Response(body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-cache' } });
	} catch {
		error(404);
	}
};

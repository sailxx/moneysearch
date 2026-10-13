import { error, json } from '@sveltejs/kit';
import { rewrite } from '#lib/server/ai.js';
import type { RequestHandler } from './$types';

/** «Переписать ИИ» в блоке обращения. Доступ закрыт так же, как ко всему сервису. */
export const POST: RequestHandler = async ({ request }) => {
	const body = (await request.json().catch(() => null)) as { text?: string; kind?: string } | null;
	const text = String(body?.text ?? '').trim();
	if (!text || text.length > 8000) error(400, 'Пустой или слишком длинный текст');
	try {
		return json({ text: await rewrite(text, body?.kind === 'message' ? 'message' : 'email') });
	} catch (e) {
		error(502, 'Локальный ИИ не ответил: ' + (e as Error).message);
	}
};

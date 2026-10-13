import { fail } from '@sveltejs/kit';
import { DEFAULT_BAD_THRESHOLD } from '#lib/constants.js';
import { redirectUri } from '#lib/server/auth.js';
import { getSettings, setSetting, SETTING_KEYS } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const s = getSettings();
	return {
		settings: { ...s, google_client_secret: '' },
		hasSecret: Boolean(s.google_client_secret),
		defaultThreshold: DEFAULT_BAD_THRESHOLD,
		redirectUri: redirectUri(event)
	};
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const f = await request.formData();
		const val = (k: string) => String(f.get(k) ?? '').trim();

		const url = val('public_url');
		if (url && !/^https?:\/\/[^/\s]+\/?$/i.test(url)) {
			return fail(400, { error: 'Адрес сервиса — только домен, например https://moneysearch.example.ru' });
		}
		const emails = val('allowed_email');
		if (val('google_client_id') && !emails) {
			return fail(400, { error: 'Укажите почту, которой разрешён вход, — иначе никто не сможет войти' });
		}
		// Снаружи нельзя оставить себя без доступа: своя почта должна остаться в списке.
		if (!locals.user?.local && locals.user?.email && !emails.toLowerCase().split(/[\s,;]+/).includes(locals.user.email)) {
			return fail(400, { error: `Нельзя убрать из списка свою почту ${locals.user.email}` });
		}

		const threshold = val('bad_threshold');
		if (threshold && !(Number(threshold) >= 1 && Number(threshold) <= 100)) {
			return fail(400, { error: 'Порог — число от 1 до 100' });
		}

		for (const k of SETTING_KEYS) {
			if (k === 'checker_paused') continue; // управляется кнопкой на главной
			if (k === 'google_client_secret' && !val(k)) continue; // пустое поле — оставить старый секрет
			setSetting(k, val(k));
		}
		return { saved: true };
	}
};

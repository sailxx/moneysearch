import { fail } from '@sveltejs/kit';
import { DEFAULT_BAD_THRESHOLD } from '#lib/constants.js';
import { redirectUri } from '#lib/server/auth.js';
import { aiConfig, aiStatus, DEFAULT_AI_MODEL, DEFAULT_AI_URL } from '#lib/server/ai.js';
import { appsScriptCode, sheetsLastError, syncSheets } from '#lib/server/export.js';
import { template } from '#lib/server/outreach/index.js';
import { DEFAULT_TEMPLATES, TEMPLATE_KEYS, TEMPLATE_TITLES, VARIABLES } from '#lib/server/outreach/templates.js';
import { getSettings, setSetting, SETTING_KEYS, type SettingKey } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const s = getSettings();
	return {
		ai: { ...aiConfig(), status: await aiStatus(), defaultUrl: DEFAULT_AI_URL, defaultModel: DEFAULT_AI_MODEL },
		sheets: {
			code: appsScriptCode(),
			syncedAt: Number(s.sheets_synced_at) || null,
			lastError: sheetsLastError()
		},
		settings: { ...s, google_client_secret: '' },
		hasSecret: Boolean(s.google_client_secret),
		defaultThreshold: DEFAULT_BAD_THRESHOLD,
		redirectUri: redirectUri(event),
		templates: TEMPLATE_KEYS.map((k) => ({
			key: k,
			title: TEMPLATE_TITLES[k],
			value: template(k),
			isDefault: !s[k].trim() || s[k].trim() === DEFAULT_TEMPLATES[k]
		})),
		variables: VARIABLES
	};
};

/** Ключи, которые сохраняются из форм этой страницы. Шаблоны — отдельной формой. */
const FORM_KEYS = SETTING_KEYS.filter(
	(k) => !['checker_paused', 'sheets_secret', 'sheets_synced_at'].includes(k) && !k.startsWith('tpl_')
);
/** Галочки: снятая галочка в форму не попадает, поэтому их сохраняем по маркеру секции. */
const CHECKBOXES: Record<string, SettingKey[]> = { sheets: ['sheets_auto'], ai: ['ai_enabled'] };

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const f = await request.formData();
		const val = (k: string) => String(f.get(k) ?? '').trim();

		if (f.has('public_url')) {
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
		}
		const threshold = val('bad_threshold');
		if (threshold && !(Number(threshold) >= 1 && Number(threshold) <= 100)) {
			return fail(400, { error: 'Порог — число от 1 до 100' });
		}

		for (const k of CHECKBOXES[String(f.get('section'))] ?? []) setSetting(k, f.get(k) === 'on' ? '1' : '');
		for (const k of FORM_KEYS) {
			if (Object.values(CHECKBOXES).flat().includes(k)) continue;
			if (!f.has(k)) continue; // поле из другой формы
			if (k === 'google_client_secret' && !val(k)) continue; // пустое поле — оставить старый секрет
			setSetting(k, k === 'sender_contacts' ? String(f.get(k) ?? '') : val(k));
		}
		return { saved: f.get('section') ?? 'main' };
	},

	sheetsSync: async ({ url }) => {
		try {
			const n = await syncSheets(getSettings().public_url.replace(/\/+$/, '') || url.origin);
			return { saved: 'sheets', synced: n };
		} catch (e) {
			return fail(400, { sheetsError: (e as Error).message });
		}
	},

	templates: async ({ request }) => {
		const f = await request.formData();
		const reset = String(f.get('reset') ?? '');
		for (const k of TEMPLATE_KEYS) {
			if (reset === k) setSetting(k, '');
			else if (f.has(k)) {
				const v = String(f.get(k) ?? '').replace(/\r\n/g, '\n').trim();
				setSetting(k, v === DEFAULT_TEMPLATES[k] ? '' : v);
			}
		}
		return { saved: 'templates' };
	}
};

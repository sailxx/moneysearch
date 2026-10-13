import { fail } from '@sveltejs/kit';
import { CATEGORIES, categoryById } from '#lib/categories.js';
import { checkerStatus, requeueDown, requeueFailed, setPaused } from '#lib/server/check/worker.js';
import { leadStats } from '#lib/server/leads.js';
import { deleteSearch, listSearches, startSearch } from '#lib/server/search.js';
import { badThreshold } from '#lib/server/settings.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	searches: listSearches(),
	stats: leadStats(badThreshold()),
	checker: checkerStatus(),
	categories: CATEGORIES.map(({ id, label }) => ({ id, label }))
});

export const actions: Actions = {
	search: async ({ request }) => {
		const f = await request.formData();
		const city = String(f.get('city') ?? '').trim();
		const category = String(f.get('category') ?? '');
		const query = String(f.get('query') ?? '').trim();
		if (!city) return fail(400, { error: 'Укажите город' });
		if (!category && !query) return fail(400, { error: 'Выберите нишу или впишите название' });
		if (category && !categoryById(category)) return fail(400, { error: 'Неизвестная ниша' });
		startSearch({ city, category, query });
		return { started: true };
	},
	delete: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		if (id) deleteSearch(id);
	},
	pause: () => setPaused(true),
	resume: () => setPaused(false),
	retryFailed: () => requeueFailed(),
	retryDown: () => requeueDown()
};

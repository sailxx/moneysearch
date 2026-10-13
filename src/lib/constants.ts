/** Этапы работы с лидом (мини-CRM). */
export const LEAD_STATUSES = {
	new: 'Новый',
	contacted: 'Написал',
	replied: 'Ответил',
	meeting: 'Встреча',
	won: 'Договор',
	lost: 'Отказ'
} as const;
export type LeadStatus = keyof typeof LEAD_STATUSES;

/** Что известно о сайте. Проверка сайтов появится на этапе 2. */
export const SITE_STATUSES = {
	pending: 'Ждёт проверки',
	unknown: 'Сайт не указан',
	none: 'Нет сайта',
	checked: 'Проверен'
} as const;
export type SiteStatus = keyof typeof SITE_STATUSES;

export const SOURCES = {
	osm: 'OpenStreetMap',
	manual: 'Вручную',
	csv: 'Импорт'
} as const;
export type Source = keyof typeof SOURCES;

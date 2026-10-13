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
	checked: 'Проверен',
	error: 'Не удалось проверить'
} as const;

/** Виды касаний в истории лида. status — смена этапа, пишется автоматически. */
export const ACTIVITY_KINDS = {
	call: 'Звонок',
	message: 'Сообщение',
	email: 'Письмо',
	meeting: 'Встреча',
	note: 'Заметка',
	status: 'Этап'
} as const;
export type ActivityKind = keyof typeof ACTIVITY_KINDS;

/** Касания, после которых обновляется «последний контакт». */
export const CONTACT_KINDS: ActivityKind[] = ['call', 'message', 'email', 'meeting'];

/** Балл, начиная с которого сайт считается плохим, если в настройках не задано иное. */
export const DEFAULT_BAD_THRESHOLD = 40;

/** Одна найденная проблема сайта. */
export interface Problem {
	code: string;
	text: string;
	points: number;
}
export type SiteStatus = keyof typeof SITE_STATUSES;

export const SOURCES = {
	osm: 'OpenStreetMap',
	manual: 'Вручную',
	csv: 'Импорт'
} as const;
export type Source = keyof typeof SOURCES;

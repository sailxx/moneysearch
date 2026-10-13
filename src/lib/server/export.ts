import { randomBytes } from 'node:crypto';
import { LEAD_STATUSES, SITE_STATUSES } from '#lib/constants.js';
import { dayInput } from '#lib/dates.js';
import { parseProblems } from './check/worker.js';
import { db, now } from './db.js';
import type { Lead } from './leads.js';
import { getSetting, setSetting } from './settings.js';

/** Столбцы выгрузки — общие для CSV и Google Таблицы. */
const COLUMNS: [string, (l: Lead) => string | number][] = [
	['Название', (l) => l.name],
	['Ниша', (l) => l.category],
	['Город', (l) => l.city],
	['Адрес', (l) => l.address],
	['Телефон', (l) => l.phone],
	['Почта', (l) => l.email],
	['Сайт', (l) => l.website],
	['Сайт: состояние', (l) => SITE_STATUSES[l.site_status] ?? l.site_status],
	['Балл (чем выше, тем хуже)', (l) => l.score ?? ''],
	['Проблемы сайта', (l) => parseProblems(l.problems).map((p) => p.text).join('; ')],
	['Этап', (l) => LEAD_STATUSES[l.status] ?? l.status],
	['Связаться', (l) => dayInput(l.next_contact_at)],
	['Заметки', (l) => l.notes],
	['Соцсети', (l) => l.socials],
	['Ссылка в Moneysearch', (l) => `/leads/${l.id}`]
];

/** Все не отсеянные лиды: сначала с худшими сайтами. */
export function exportRows(base = ''): { header: string[]; rows: (string | number)[][] } {
	const leads = db()
		.prepare("SELECT * FROM leads WHERE excluded = '' ORDER BY score IS NULL, score DESC, id")
		.all() as unknown as Lead[];
	return {
		header: COLUMNS.map(([h]) => h),
		rows: leads.map((l) => COLUMNS.map(([h, f]) => (h === 'Ссылка в Moneysearch' ? (base ? base + f(l) : '') : f(l))))
	};
}

/** CSV для Excel: точка с запятой и BOM, чтобы кириллица открылась без танцев. */
export function exportCsv(leads: Lead[]): string {
	const cell = (v: string | number) => {
		const s = String(v);
		return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const cols = COLUMNS.filter(([h]) => h !== 'Ссылка в Moneysearch');
	const lines = [cols.map(([h]) => h), ...leads.map((l) => cols.map(([, f]) => f(l)))];
	return '﻿' + lines.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

// ---------- Google Таблица через веб-приложение Apps Script ----------

/** Секрет, который знает только скрипт в вашей таблице. Создаётся при первом обращении. */
export function sheetsSecret(): string {
	let s = getSetting('sheets_secret');
	if (!s) {
		s = randomBytes(18).toString('base64url');
		setSetting('sheets_secret', s);
	}
	return s;
}

/** Код для «Расширения → Apps Script» в Google Таблице. */
export function appsScriptCode(): string {
	return `// Moneysearch → Google Таблица. Вставьте в «Расширения → Apps Script» и разверните как веб-приложение.
const SECRET = '${sheetsSecret()}';
const SHEET = 'Лиды';

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (data.secret !== SECRET) return ContentService.createTextOutput('forbidden');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  const values = [data.header].concat(data.rows);
  sh.clear();
  sh.getRange(1, 1, values.length, data.header.length).setValues(values);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, data.header.length).setFontWeight('bold');
  sh.getRange(1, data.header.length + 2).setValue('Обновлено: ' + new Date().toLocaleString('ru-RU'));
  return ContentService.createTextOutput('ok ' + data.rows.length);
}
`;
}

/** Текст с «=» таблица посчитала бы формулой (в том числе чужой, с сайта) — апостроф делает его текстом. */
export const sheetCell = (v: string | number) => (typeof v === 'string' && v.startsWith('=') ? "'" + v : String(v));

/** Отправляет все лиды в таблицу. Возвращает число строк. */
export async function syncSheets(base: string): Promise<number> {
	const url = getSetting('sheets_url').trim();
	if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
		throw new Error('Вставьте адрес веб-приложения вида https://script.google.com/macros/s/…/exec');
	}
	const { header, rows } = exportRows(base);
	const r = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ secret: sheetsSecret(), header, rows: rows.map((r) => r.map(sheetCell)) }),
		redirect: 'follow',
		signal: AbortSignal.timeout(120_000)
	});
	const text = (await r.text()).trim();
	if (!r.ok || !text.startsWith('ok')) {
		throw new Error(text === 'forbidden' ? 'Скрипт в таблице с другим секретом — вставьте код заново' : `Таблица ответила ${r.status}: ${text.slice(0, 120)}`);
	}
	setSetting('sheets_synced_at', String(now()));
	return rows.length;
}

/** Были ли изменения в лидах после последней выгрузки. */
export function sheetsDirty(): boolean {
	const synced = Number(getSetting('sheets_synced_at')) || 0;
	const { t } = db().prepare('SELECT max(max(updated_at), coalesce(max(checked_at), 0)) AS t FROM leads').get() as { t: number | null };
	return (t ?? 0) > synced;
}

const gs = globalThis as { __moneysearchSheets?: { started: boolean; lastError: string } };
const sheetsState = (gs.__moneysearchSheets ??= { started: false, lastError: '' });
export const sheetsLastError = () => sheetsState.lastError;

/** Раз в 10 минут выгружает лиды в таблицу, если включено и что-то изменилось. */
export function startSheetsSync() {
	if (sheetsState.started || process.env.MONEYSEARCH_NO_CHECKER) return;
	sheetsState.started = true;
	setInterval(async () => {
		if (getSetting('sheets_auto') !== '1' || !getSetting('sheets_url') || !sheetsDirty()) return;
		try {
			await syncSheets(getSetting('public_url').replace(/\/+$/, ''));
			sheetsState.lastError = '';
		} catch (e) {
			sheetsState.lastError = (e as Error).message;
			console.error('Выгрузка в Google Таблицу:', sheetsState.lastError);
		}
	}, 10 * 60_000);
}

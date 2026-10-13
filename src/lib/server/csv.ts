import type { LeadInput } from './leads.js';

/** CSV → строки. Разделитель (; , или таб) определяется по первой строке, кавычки поддерживаются. */
export function parseCsv(text: string): string[][] {
	text = text.replace(/^﻿/, '');
	const nl = text.indexOf('\n');
	const firstLine = nl === -1 ? text : text.slice(0, nl);
	const delim = [';', '\t', ','].reduce((best, d) =>
		firstLine.split(d).length > firstLine.split(best).length ? d : best
	);

	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quoted) {
			if (ch === '"' && text[i + 1] === '"') cell += '"', i++;
			else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"' && cell === '') quoted = true;
		else if (ch === delim) row.push(cell), (cell = '');
		else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && text[i + 1] === '\n') i++;
			row.push(cell);
			if (row.some((c) => c.trim())) rows.push(row);
			row = [];
			cell = '';
		} else cell += ch;
	}
	row.push(cell);
	if (row.some((c) => c.trim())) rows.push(row);
	return rows;
}

const FIELDS: Record<string, RegExp> = {
	name: /^(название|наименование|имя|компания|организация|фирма|name|title|company)/i,
	phone: /^(телефон|тел|phone|номер)/i,
	website: /^(сайт|веб|website|site|url|www)/i,
	email: /^(e-?mail|почта|эл)/i,
	address: /^(адрес|address)/i,
	city: /^(город|населённый|населенный|city)/i,
	category: /^(категория|рубрика|ниша|вид деятельности|category|rubric)/i
};

export type CsvField = keyof typeof FIELDS;

/** Какому полю лида соответствует каждый столбец (по заголовкам). */
export function mapColumns(header: string[]): Partial<Record<CsvField, number>> {
	const map: Partial<Record<CsvField, number>> = {};
	header.forEach((h, i) => {
		for (const [f, re] of Object.entries(FIELDS) as [CsvField, RegExp][]) {
			if (map[f] === undefined && re.test(h.trim())) {
				map[f] = i;
				break;
			}
		}
	});
	return map;
}

export function csvToLeads(text: string, defaults: { city?: string; category?: string }) {
	const rows = parseCsv(text);
	if (rows.length < 2) throw new Error('В файле нет строк с данными');
	const map = mapColumns(rows[0]);
	if (map.name === undefined) throw new Error('Не нашёл столбец с названием (например «Название» или «Компания»)');

	const get = (r: string[], f: CsvField) => (map[f] === undefined ? '' : (r[map[f]!] ?? '').trim());
	const leads: LeadInput[] = [];
	for (const r of rows.slice(1)) {
		const name = get(r, 'name');
		if (!name) continue;
		leads.push({
			name,
			phone: get(r, 'phone'),
			website: get(r, 'website'),
			email: get(r, 'email'),
			address: get(r, 'address'),
			city: get(r, 'city') || defaults.city || '',
			category: get(r, 'category') || defaults.category || '',
			source: 'csv'
		});
	}
	return { leads, columns: map };
}

import { beforeEach, describe, expect, it } from 'vitest';
import { open, useDb } from './db.js';
import { normalizePhone, normalizeWebsite, phoneKey, websiteHost } from './normalize.js';
import { getLead, listLeads, updateLead, upsertLead } from './leads.js';
import { areaIdOf, buildOverpassQuery, osmToLead } from './sources/osm.js';
import { csvToLeads, parseCsv } from './csv.js';

describe('normalize', () => {
	it('сайт', () => {
		expect(normalizeWebsite('www.Clinic.ru/')).toBe('http://www.clinic.ru');
		expect(normalizeWebsite('https://a.ru/about?x=1; b.ru')).toBe('https://a.ru/about?x=1');
		expect(normalizeWebsite('mailto:a@b.ru')).toBe('');
		expect(normalizeWebsite('нет')).toBe('');
		expect(websiteHost('http://www.clinic.ru/x')).toBe('clinic.ru');
	});
	it('телефон', () => {
		expect(normalizePhone('8 (843) 123-45-67')).toBe('+7 (843) 123-45-67');
		expect(normalizePhone('+78431234567; +79001112233')).toBe('+7 (843) 123-45-67');
		expect(normalizePhone('9001112233')).toBe('+7 (900) 111-22-33');
		expect(normalizePhone('—')).toBe('');
		expect(phoneKey('+7 (843) 123-45-67')).toBe('8431234567');
	});
});

describe('leads', () => {
	beforeEach(() => useDb(open(':memory:')));

	it('склеивает дубли по сайту и телефону и дозаполняет поля', () => {
		const a = upsertLead({ name: 'Улыбка', city: 'Казань', website: 'ulybka.ru', source: 'osm', source_id: 'node/1' });
		expect(a.added).toBe(true);
		expect(getLead(a.id)!.site_status).toBe('pending');

		const b = upsertLead({ name: 'Стоматология Улыбка', website: 'https://www.ulybka.ru/', phone: '88431234567', source: 'csv' });
		expect(b).toEqual({ id: a.id, added: false });
		expect(getLead(a.id)!.phone).toBe('+7 (843) 123-45-67');

		const c = upsertLead({ name: 'Другое имя', phone: '+7 843 123 45 67', source: 'manual' });
		expect(c.id).toBe(a.id);

		const d = upsertLead({ name: 'улыбка', city: 'казань', source: 'manual' });
		expect(d.id).toBe(a.id);

		const e = upsertLead({ name: 'Улыбка', city: 'Москва', source: 'manual' });
		expect(e.added).toBe(true);
		expect(getLead(e.id)!.site_status).toBe('unknown');
	});

	it('фильтры и статус сайта при правке', () => {
		const { id } = upsertLead({ name: 'Автосервис', city: 'Казань', source: 'manual' });
		upsertLead({ name: 'Кафе', city: 'Казань', website: 'cafe.ru', source: 'manual' });
		expect(listLeads({ site: 'without' }).total).toBe(1);
		expect(listLeads({ site: 'with' }).total).toBe(1);
		expect(listLeads({ q: 'кафе' }).total).toBe(1);
		expect(listLeads({ q: 'КАФЕ' }).total).toBe(1);
		expect(listLeads({ q: '100%' }).total).toBe(0);

		updateLead(id, { no_site: true });
		expect(getLead(id)!.site_status).toBe('none');
		updateLead(id, { website: 'avto.ru', status: 'contacted' });
		expect(getLead(id)).toMatchObject({ site_status: 'pending', status: 'contacted', site_host: 'avto.ru' });
	});
});

describe('osm', () => {
	it('area id', () => {
		expect(areaIdOf('relation', 3437391)).toBe(3603437391);
		expect(areaIdOf('node', 1)).toBeNull();
	});

	it('запрос Overpass', () => {
		const area = { name: 'Казань', areaId: 3603437391, lat: 55.79, lon: 49.11 };
		expect(buildOverpassQuery(area, ['"amenity"="dentist"'])).toBe(
			'[out:json][timeout:90];area(id:3603437391)->.a;(nwr["amenity"="dentist"](area.a););out center tags;'
		);
		const q = buildOverpassQuery({ ...area, areaId: null }, [], 'Бар "Ёж" (центр)');
		expect(q).toContain('nwr["name"~"Бар \\"Ёж\\" \\(центр\\)",i]');
		expect(q).toContain('(around:15000,55.79,49.11)');
	});

	it('элемент → лид', () => {
		const lead = osmToLead(
			{
				type: 'way',
				id: 5,
				center: { lat: 1, lon: 2 },
				tags: { name: 'Зуб', 'addr:street': 'улица Баумана', 'addr:housenumber': '7', 'contact:phone': '+7 843 000-00-00', 'contact:vk': 'https://vk.com/zub' }
			},
			'Стоматологии',
			'Казань',
			3
		);
		expect(lead).toMatchObject({ name: 'Зуб', address: 'улица Баумана, 7', city: 'Казань', lat: 1, source_id: 'way/5', socials: 'https://vk.com/zub' });
		expect(osmToLead({ type: 'node', id: 1, tags: { amenity: 'dentist' } }, '', '', null)).toBeNull();
	});
});

describe('csv', () => {
	it('разбор с кавычками и точкой с запятой', () => {
		expect(parseCsv('a;b\r\n"x;y";"he said ""hi"""\n')).toEqual([['a', 'b'], ['x;y', 'he said "hi"']]);
	});
	it('столбцы по заголовкам', () => {
		const { leads } = csvToLeads('Компания,Телефон,Сайт\nРомашка,89001112233,romashka.ru\n,,\n', { city: 'Казань' });
		expect(leads).toEqual([
			expect.objectContaining({ name: 'Ромашка', phone: '89001112233', website: 'romashka.ru', city: 'Казань', source: 'csv' })
		]);
		expect(() => csvToLeads('a,b\n1,2', {})).toThrow(/названием/);
	});
});

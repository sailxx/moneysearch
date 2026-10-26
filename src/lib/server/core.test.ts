import { beforeEach, describe, expect, it } from 'vitest';
import { open, useDb } from './db.js';
import { isPrivateHost, normalizePhone, normalizeWebsite, phoneKey, websiteHost } from './normalize.js';
import { isLocalRequest, tailscaleUser } from './auth.js';
import { applyExclusions, dueLeads, getLead, listLeads, pipeline, setExcluded, setNextContact, updateLead, upsertLead } from './leads.js';
import { addActivity, listActivities } from './activity.js';
import { excludeReason } from './exclude.js';
import { addDays, dayInput, dayLabel, endOfDay, parseDay } from '#lib/dates.js';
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
	it('адреса внутренней сети не принимаются как сайт', () => {
		for (const bad of ['http://127.0.0.1:5180/settings', '192.168.0.1', 'http://10.1.2.3', 'http://169.254.169.254/latest', 'http://172.20.0.5', 'http://100.101.102.103', 'http://[::1]:5180', 'router.local', 'nas.lan', 'http://localhost.localdomain'])
			expect(normalizeWebsite(bad), bad).toBe('');
		expect(normalizeWebsite('http://172.32.0.1')).toBe('http://172.32.0.1');
		expect(normalizeWebsite('clinic.ru')).toBe('http://clinic.ru');
		expect(isPrivateHost('8.8.8.8')).toBe(false);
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

describe('отсев', () => {
	beforeEach(() => useDb(open(':memory:')));

	it('правила', () => {
		expect(excludeReason({ name: 'ГАУЗ «Городская поликлиника № 7»' })).toBeTruthy();
		expect(excludeReason({ name: 'Стоматологическая поликлиника №9' })).toMatch(/нумерованная/);
		expect(excludeReason({ name: 'Улыбка', host: 'zdrav.tatar.ru' })).toMatch(/государственный сайт/);
		expect(excludeReason({ name: 'Зуб', operatorType: 'government' })).toMatch(/OpenStreetMap/);
		expect(excludeReason({ name: 'Стоматология «Гаудент»' })).toBe('');
		expect(excludeReason({ name: 'Клиника доктора Губаева' })).toBe('');
		expect(excludeReason({ name: 'Салон «Мегаполис»', host: 'megapolis-kzn.ru' })).toBe('');
	});

	it('отсеянные скрыты из списка и очереди, ручное решение не перебивается', () => {
		const gov = upsertLead({ name: 'Детская поликлиника № 3', website: 'dp3.ru', source: 'osm', source_id: 'node/9' });
		const biz = upsertLead({ name: 'Зубная фея', website: 'feya.ru', source: 'manual' });
		expect(getLead(gov.id)!.excluded).toBeTruthy();
		expect(listLeads({}).leads.map((l) => l.id)).toEqual([biz.id]);
		expect(listLeads({ excluded: 'only' }).total).toBe(1);

		setExcluded(gov.id, '');
		applyExclusions();
		expect(getLead(gov.id)!.excluded).toBe('');
		setExcluded(biz.id, 'не наш клиент');
		expect(listLeads({}).leads.map((l) => l.id)).toEqual([gov.id]);
	});
});

describe('CRM', () => {
	beforeEach(() => useDb(open(':memory:')));

	it('смена этапа пишется в историю, касание обновляет последний контакт', () => {
		const { id } = upsertLead({ name: 'Ромашка', source: 'manual' });
		updateLead(id, { status: 'contacted' });
		addActivity(id, 'call', 'Позвонил, попросили КП на почту');
		addActivity(id, 'note', 'ЛПР — главврач');
		const acts = listActivities(id);
		expect(acts.map((a) => a.kind).sort()).toEqual(['call', 'note', 'status']);
		expect(acts.find((a) => a.kind === 'status')!.text).toBe('Новый → Написал');
		expect(getLead(id)!.last_contact_at).toBeGreaterThan(0);
		expect(listLeads({ status: 'active' }).total).toBe(1);
	});

	it('кому звонить сегодня', () => {
		const a = upsertLead({ name: 'Вчерашний', source: 'manual' }).id;
		const b = upsertLead({ name: 'Завтрашний', source: 'manual' }).id;
		const c = upsertLead({ name: 'Закрытый', source: 'manual' }).id;
		setNextContact(a, addDays(-1));
		setNextContact(b, addDays(1));
		setNextContact(c, addDays(0));
		updateLead(c, { status: 'won' });
		expect(dueLeads(endOfDay()).map((l) => l.id)).toEqual([a]);
		expect(pipeline()).toMatchObject({ new: 2, won: 1 });
	});

	it('даты', () => {
		expect(dayInput(parseDay('2026-10-20'))).toBe('2026-10-20');
		expect(parseDay('20.10.2026')).toBeNull();
		expect(dayLabel(addDays(0))).toBe('сегодня');
		expect(dayLabel(addDays(-3))).toBe('просрочено на 3 дн.');
	});
});

describe('доступ без входа', () => {
	const ev = (headers: Record<string, string>, ip = '127.0.0.1') =>
		({ request: new Request('http://x/', { headers }), getClientAddress: () => ip }) as never;
	it('локальный запрос только по localhost / 127.0.0.1 / [::1]', () => {
		expect(isLocalRequest(ev({ host: '127.0.0.1:5180' }))).toBe(true);
		expect(isLocalRequest(ev({ host: 'localhost:5180' }))).toBe(true);
		expect(isLocalRequest(ev({ host: '[::1]:5180' }, '::1'))).toBe(true);
		expect(isLocalRequest(ev({ host: 'evil.example:5180' }))).toBe(false); // DNS rebinding
		expect(isLocalRequest(ev({ host: '127.0.0.1:5180', 'x-forwarded-for': '1.2.3.4' }))).toBe(false);
		expect(isLocalRequest(ev({ host: '127.0.0.1:5180' }, '192.168.0.5'))).toBe(false);
	});
	it('логин Tailscale только с именем устройства *.ts.net', () => {
		const login = 'owner@example.com';
		expect(tailscaleUser(ev({ host: 'pc.tail1234.ts.net', 'tailscale-user-login': login }))).toBe(login);
		expect(tailscaleUser(ev({ host: 'evil.example', 'tailscale-user-login': login }))).toBeNull();
		expect(tailscaleUser(ev({ host: '127.0.0.1:5180', 'tailscale-user-login': login }))).toBeNull();
	});
});

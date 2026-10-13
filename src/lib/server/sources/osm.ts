import { db, now } from '../db.js';
import type { LeadInput } from '../leads.js';

/** Nominatim и Overpass требуют внятный User-Agent. */
const UA = 'Moneysearch/0.1 (self-hosted lead finder)';

const OVERPASS = [
	'https://overpass-api.de/api/interpreter',
	'https://overpass.private.coffee/api/interpreter',
	'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

export interface CityArea {
	name: string;
	/** Overpass area id, если город — полигон. */
	areaId: number | null;
	lat: number;
	lon: number;
}

interface NominatimHit {
	osm_type: 'node' | 'way' | 'relation';
	osm_id: number;
	lat: string;
	lon: string;
	name: string;
	addresstype?: string;
}

/** Overpass area id из объекта OSM: relation → 3600000000 + id, way → 2400000000 + id. */
export function areaIdOf(type: string, id: number): number | null {
	if (type === 'relation') return 3600000000 + id;
	if (type === 'way') return 2400000000 + id;
	return null;
}

/** Ищет город в Nominatim; ответ кешируется в базе — сервис просит не чаще 1 запроса в секунду. */
export async function geocodeCity(city: string): Promise<CityArea> {
	const key = city.trim().toLowerCase();
	const cached = db().prepare('SELECT data FROM geocache WHERE query = ?').get(key) as { data: string } | undefined;
	if (cached) return JSON.parse(cached.data);

	const url =
		'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=ru&accept-language=ru&q=' +
		encodeURIComponent(city);
	const r = await fetch(url, { headers: { 'User-Agent': UA } });
	if (!r.ok) throw new Error(`Nominatim ответил ${r.status}`);
	const hits = (await r.json()) as NominatimHit[];
	// Город-полигон лучше точки: по нему можно искать «внутри города».
	const hit = hits.find((h) => h.osm_type === 'relation') ?? hits[0];
	if (!hit) throw new Error(`Город «${city}» не найден в OpenStreetMap`);

	const area: CityArea = {
		name: hit.name || city,
		areaId: areaIdOf(hit.osm_type, hit.osm_id),
		lat: Number(hit.lat),
		lon: Number(hit.lon)
	};
	db().prepare('INSERT OR REPLACE INTO geocache (query, data, created_at) VALUES (?, ?, ?)').run(
		key,
		JSON.stringify(area),
		now()
	);
	return area;
}

const POI_KEYS = '^(amenity|shop|office|craft|healthcare|leisure|tourism)$';

/** Экранирует строку для регулярки внутри кавычек Overpass. */
export function overpassRegex(text: string): string {
	return text
		.trim()
		.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
		.replace(/"/g, '\\"');
}

/** Запрос Overpass: по фильтрам тегов ниши и/или по названию, в пределах города. */
export function buildOverpassQuery(area: CityArea, filters: string[], nameQuery = ''): string {
	const scope = area.areaId != null ? '(area.a)' : `(around:15000,${area.lat},${area.lon})`;
	const name = nameQuery.trim() ? `["name"~"${overpassRegex(nameQuery)}",i]` : '';
	const parts = filters.length
		? filters.map((f) => `nwr[${f}]${name}${scope};`)
		: [`nwr${name}[~"${POI_KEYS}"~"."]${scope};`];
	return [
		'[out:json][timeout:90];',
		area.areaId != null ? `area(id:${area.areaId})->.a;` : '',
		`(${parts.join('')});`,
		'out center tags;'
	].join('');
}

export interface OsmElement {
	type: 'node' | 'way' | 'relation';
	id: number;
	lat?: number;
	lon?: number;
	center?: { lat: number; lon: number };
	tags?: Record<string, string>;
}

/**
 * Перебирает зеркала Overpass. Пустой ответ перепроверяется на следующем зеркале:
 * перегруженный сервер иногда отдаёт 0 объектов вместо ошибки.
 */
export async function runOverpass(query: string): Promise<OsmElement[]> {
	let lastError = '';
	let empty = false;
	for (const endpoint of OVERPASS) {
		const host = new URL(endpoint).host;
		try {
			const r = await fetch(endpoint, {
				method: 'POST',
				headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
				body: 'data=' + encodeURIComponent(query),
				signal: AbortSignal.timeout(120_000)
			});
			if (!r.ok) {
				lastError = `${host} ответил ${r.status}`;
				console.warn('Overpass:', lastError);
				continue;
			}
			const j = (await r.json()) as { elements?: OsmElement[]; remark?: string };
			if (j.remark) console.warn('Overpass:', host, j.remark);
			if (j.remark && /error|timed out|timeout|memory/i.test(j.remark)) {
				lastError = `${host}: ${j.remark}`;
				continue;
			}
			const elements = j.elements ?? [];
			if (elements.length) return elements;
			empty = true;
			console.warn('Overpass:', host, 'вернул 0 объектов, проверяю на другом зеркале');
		} catch (e) {
			lastError = `${host}: ${(e as Error).message}`;
			console.warn('Overpass:', lastError);
		}
	}
	if (empty) return [];
	throw new Error('Overpass недоступен: ' + lastError);
}

const tag = (t: Record<string, string>, ...keys: string[]) => {
	for (const k of keys) if (t[k]) return t[k];
	return '';
};

const SOCIAL_KEYS = ['contact:vk', 'contact:telegram', 'contact:instagram', 'contact:whatsapp', 'contact:facebook', 'contact:ok', 'contact:youtube'];

/** Элемент OSM → лид. Без названия — null: безымянные точки бесполезны. */
export function osmToLead(el: OsmElement, category: string, city: string, searchId: number | null): LeadInput | null {
	const t = el.tags ?? {};
	const name = tag(t, 'name', 'brand', 'operator');
	if (!name) return null;

	const street = tag(t, 'addr:street', 'addr:place');
	const house = tag(t, 'addr:housenumber');
	const address = [street, house].filter(Boolean).join(', ') || tag(t, 'addr:full');

	return {
		name,
		category,
		city: tag(t, 'addr:city') || city,
		address,
		phone: tag(t, 'phone', 'contact:phone', 'contact:mobile'),
		email: tag(t, 'email', 'contact:email'),
		website: tag(t, 'website', 'contact:website', 'url'),
		socials: SOCIAL_KEYS.map((k) => t[k]).filter(Boolean).join(' '),
		lat: el.lat ?? el.center?.lat ?? null,
		lon: el.lon ?? el.center?.lon ?? null,
		source: 'osm',
		source_id: `${el.type}/${el.id}`,
		search_id: searchId,
		operatorType: tag(t, 'operator:type'),
		operator: tag(t, 'operator')
	};
}

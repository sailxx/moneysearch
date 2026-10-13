/**
 * Google PageSpeed Insights для телефона. Ключ бесплатный и без карты;
 * без ключа Google почти сразу отвечает «слишком много запросов», поэтому без него не вызываем.
 */
export async function pageSpeed(url: string, key: string): Promise<number | null> {
	if (!key) return null;
	const api =
		'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance' +
		`&url=${encodeURIComponent(url)}&key=${encodeURIComponent(key)}`;
	try {
		const r = await fetch(api, { signal: AbortSignal.timeout(90_000) });
		if (!r.ok) return null;
		const j = (await r.json()) as { lighthouseResult?: { categories?: { performance?: { score?: number | null } } } };
		const score = j.lighthouseResult?.categories?.performance?.score;
		return typeof score === 'number' ? Math.round(score * 100) : null;
	} catch {
		return null;
	}
}

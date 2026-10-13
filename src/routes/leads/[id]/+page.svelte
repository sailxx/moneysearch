<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { LEAD_STATUSES, SITE_STATUSES, SOURCES } from '#lib/constants.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const l = $derived(data.lead);

	const yandexMaps = $derived(
		'https://yandex.ru/maps/?text=' + encodeURIComponent([l.name, l.city, l.address].filter(Boolean).join(', '))
	);
	const osmLink = $derived(
		l.source === 'osm' && l.source_id ? `https://www.openstreetmap.org/${l.source_id}` : ''
	);
	const fmt = (t: number) => new Date(t).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
	const f = $derived(data.facts);
	const scoreCls = (s: number) => (s >= data.threshold ? 'bad' : s >= data.threshold / 2 ? 'warn' : 'ok');

	// Ждём результата проверки, если сайт в очереди.
	$effect(() => {
		if (l.site_status !== 'pending') return;
		const t = setInterval(() => invalidateAll(), 4000);
		return () => clearInterval(t);
	});
</script>

<svelte:head><title>{l.name} — Moneysearch</title></svelte:head>

<div class="stack">
	<div>
		<a class="small" href="/leads">← Все лиды</a>
		<h1>{l.name}</h1>
		<p class="muted">
			{[l.category, l.city, l.address].filter(Boolean).join(' · ')}
		</p>
		<p class="links small">
			<a href={yandexMaps} target="_blank" rel="noreferrer noopener">Найти в Яндекс Картах</a>
			{#if osmLink}<a href={osmLink} target="_blank" rel="noreferrer noopener">Открыть в OpenStreetMap</a>{/if}
			{#if l.website}<a href={l.website} target="_blank" rel="noreferrer noopener">Открыть сайт</a>{/if}
		</p>
		{#if page.url.searchParams.has('duplicate')}
			<p class="notice warn">Такой бизнес уже был в базе — открыл его. Пустые поля дополнены новыми данными.</p>
		{/if}
	</div>

	{#if l.website}
		<section class="card site">
			<div class="site-head">
				<div>
					<h2>Сайт</h2>
					<p class="small muted">
						{#if l.site_status === 'checked' && l.checked_at}
							Проверен {fmt(l.checked_at)}{f && f.finalUrl !== l.website ? ` · открылся как ${f.finalUrl}` : ''}
						{:else if l.site_status === 'pending'}
							В очереди на проверку{l.check_priority ? ' — следующим' : ''}…
						{:else if l.site_status === 'error'}
							Не удалось проверить: {l.check_error}
						{/if}
					</p>
				</div>
				{#if l.score !== null}
					<div class="score big {scoreCls(l.score)}" title="Балл «плохости»: чем выше, тем хуже сайт">{l.score}</div>
				{/if}
				<form method="post" action="?/recheck" use:enhance>
					<button class="secondary" disabled={l.site_status === 'pending'}>Перепроверить</button>
				</form>
			</div>

			{#if data.problems.length}
				<ul class="problems">
					{#each data.problems as p (p.code + p.text)}
						<li><span class="pts">+{p.points}</span>{p.text}</li>
					{/each}
				</ul>
			{:else if l.site_status === 'checked'}
				<p class="notice">Серьёзных проблем не нашлось — сайт в порядке.</p>
			{/if}

			{#if data.shots.mobile || data.shots.desktop}
				<div class="shots">
					{#if data.shots.mobile}
						<figure class="phone">
							<a href="/shots/{l.id}-mobile.jpg?v={l.checked_at}" target="_blank"
								><img src="/shots/{l.id}-mobile.jpg?v={l.checked_at}" alt="Сайт на телефоне" loading="lazy" /></a
							>
							<figcaption>Телефон</figcaption>
						</figure>
					{/if}
					{#if data.shots.desktop}
						<figure class="desktop">
							<a href="/shots/{l.id}-desktop.jpg?v={l.checked_at}" target="_blank"
								><img src="/shots/{l.id}-desktop.jpg?v={l.checked_at}" alt="Сайт на компьютере" loading="lazy" /></a
							>
							<figcaption>Компьютер</figcaption>
						</figure>
					{/if}
				</div>
			{/if}

			{#if f && f.status !== null && !f.socialOnly}
				<dl class="small facts">
					<dt>Загрузка</dt>
					<dd>{f.loadMs === null ? 'дольше 20 с' : `${(f.loadMs / 1000).toFixed(1)} с`}</dd>
					{#if f.psiPerformance !== null}<dt>PageSpeed</dt><dd>{f.psiPerformance} из 100</dd>{/if}
					<dt>Вес</dt>
					<dd>{(f.bytes / 1_000_000).toFixed(1)} МБ, {f.requests} запросов</dd>
					<dt>Заявки</dt>
					<dd>
						{[f.hasForm && 'форма', f.hasCta && 'кнопка действия', f.hasTelLink && 'телефон по нажатию', f.hasMessenger && 'мессенджер']
							.filter(Boolean)
							.join(', ') || 'ничего'}
					</dd>
					{#if f.generator}<dt>Платформа</dt><dd>{f.generator}</dd>{/if}
					{#if f.title}<dt>Заголовок</dt><dd>{f.title}</dd>{/if}
				</dl>
			{/if}
		</section>
	{/if}

	<form
		class="grid"
		method="post"
		action="?/save"
		use:enhance={() =>
			({ update }) =>
				update({ reset: false })}
	>
		<section class="card stack">
			<h2>Данные</h2>
			<label>Название <input name="name" value={l.name} required /></label>
			<div class="two">
				<label>Ниша <input name="category" value={l.category} /></label>
				<label>Город <input name="city" value={l.city} /></label>
			</div>
			<label>Адрес <input name="address" value={l.address} /></label>
			<div class="two">
				<label>Телефон <input name="phone" value={l.phone} inputmode="tel" /></label>
				<label>Почта <input name="email" value={l.email} type="email" /></label>
			</div>
			<label>Сайт <input name="website" value={l.website} placeholder="example.ru" /></label>
			<label class="check">
				<input type="checkbox" name="no_site" checked={l.site_status === 'none'} />
				Сайта точно нет (проверил сам)
			</label>
			<label>Соцсети <input name="socials" value={l.socials} placeholder="ссылки через пробел" /></label>
		</section>

		<section class="card stack">
			<h2>Работа с лидом</h2>
			<label>
				Этап
				<select name="status" value={l.status}>
					{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
				</select>
			</label>
			<label>Заметки <textarea name="notes" rows="8" placeholder="С кем говорил, о чём договорились…">{l.notes}</textarea></label>
			<dl class="small">
				<dt>Сайт</dt>
				<dd>{SITE_STATUSES[l.site_status]}</dd>
				<dt>Источник</dt>
				<dd>{SOURCES[l.source] ?? l.source}</dd>
				<dt>Добавлен</dt>
				<dd>{fmt(l.created_at)}</dd>
				<dt>Изменён</dt>
				<dd>{fmt(l.updated_at)}</dd>
			</dl>
			{#if form && 'error' in form}<p class="notice error">{form.error}</p>{/if}
			{#if form && 'saved' in form}<p class="notice">Сохранено</p>{/if}
			<div class="row">
				<button>Сохранить</button>
				<button
					class="danger"
					formaction="?/delete"
					onclick={(e) => {
						if (!confirm('Удалить этого лида?')) e.preventDefault();
					}}>Удалить</button
				>
			</div>
		</section>
	</form>
</div>

<style>
	.links {
		display: flex;
		gap: 16px;
		flex-wrap: wrap;
		margin: 4px 0 0;
	}
	.site-head {
		display: flex;
		gap: 16px;
		align-items: center;
		flex-wrap: wrap;
	}
	.site-head > div:first-child {
		flex: 1 1 240px;
	}
	.site-head h2 {
		margin-bottom: 2px;
	}
	.site-head p {
		margin: 0;
	}
	.score.big {
		font-size: 26px;
		height: 52px;
		min-width: 64px;
		border-radius: 12px;
	}
	.problems {
		list-style: none;
		padding: 0;
		margin: 16px 0 0;
		display: grid;
		gap: 6px;
	}
	.problems li {
		display: flex;
		gap: 10px;
		align-items: baseline;
	}
	.pts {
		flex: none;
		min-width: 38px;
		font-size: 12px;
		font-weight: 700;
		color: var(--danger);
		font-variant-numeric: tabular-nums;
	}
	.shots {
		display: flex;
		gap: 16px;
		margin-top: 16px;
		align-items: flex-start;
		overflow-x: auto;
	}
	figure {
		margin: 0;
	}
	figure img {
		display: block;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface-2);
	}
	.phone img {
		width: 160px;
	}
	.desktop img {
		width: min(480px, 70vw);
	}
	figcaption {
		font-size: 12px;
		color: var(--muted);
		margin-top: 4px;
	}
	.facts {
		margin-top: 16px;
	}
	.grid {
		display: grid;
		grid-template-columns: 3fr 2fr;
		gap: 16px;
		align-items: start;
	}
	@media (max-width: 800px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	@media (max-width: 500px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
	.check {
		display: flex;
		gap: 8px;
		align-items: center;
		color: var(--text);
		font-size: 14px;
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 16px;
		margin: 0;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
</style>

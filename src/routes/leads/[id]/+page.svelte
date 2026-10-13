<script lang="ts">
	import { enhance } from '$app/forms';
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

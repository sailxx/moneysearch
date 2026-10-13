<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { LEAD_STATUSES, SITE_STATUSES } from '#lib/constants.js';
	import { dayLabel, daysFromToday } from '#lib/dates.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Выбранные лиды на текущей странице — для массовых действий.
	const selected = new SvelteSet<number>();
	const allSelected = $derived(data.leads.length > 0 && data.leads.every((l) => selected.has(l.id)));
	function toggleAll() {
		if (allSelected) selected.clear();
		else for (const l of data.leads) selected.add(l.id);
	}
	function toggle(id: number) {
		if (selected.has(id)) selected.delete(id);
		else selected.add(id);
	}
	// Ушли на другую страницу или сменили фильтры — выбор сбрасывается.
	$effect(() => {
		void page.url.search;
		untrack(() => selected.clear());
	});
	let bulkStatus = $state('');
	let bulkNext = $state('');

	const pages = $derived(Math.max(1, Math.ceil(data.total / data.pageSize)));

	function pageHref(n: number) {
		const p = new URLSearchParams(page.url.search);
		p.set('page', String(n));
		return '?' + p;
	}

	const SITE_CLS: Record<string, string> = { pending: 'warn', none: 'bad', unknown: '', checked: 'ok', error: '' };
	const scoreCls = (s: number) => (s >= data.filter.threshold ? 'bad' : s >= data.filter.threshold / 2 ? 'warn' : 'ok');

	const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
	const submit = (e: Event) => (e.currentTarget as HTMLSelectElement).form?.requestSubmit();
</script>

<div class="stack">
	<div>
		<h1>Лиды</h1>
		<p class="muted">
			{data.total} {data.total === 1 ? 'бизнес' : 'бизнесов'}{data.filter.search ? ' из выбранного поиска' : ''}
			{#if data.filter.excluded}
				· показаны отсеянные · <a href="/leads">к обычному списку</a>
			{:else if data.excludedCount}
				· <a href="/leads?excluded=only">отсеяно {data.excludedCount}</a>
			{/if}
		</p>
	</div>

	<form class="card filters" method="get">
		{#if data.filter.search}<input type="hidden" name="search" value={data.filter.search} />{/if}
		{#if data.filter.excluded}<input type="hidden" name="excluded" value="only" />{/if}
		<label class="grow">
			Поиск
			<input name="q" value={data.filter.q ?? ''} placeholder="название, адрес, телефон, сайт, заметки" />
		</label>
		<label>
			Город
			<select name="city" value={data.filter.city ?? ''} onchange={submit}>
				<option value="">Все</option>
				{#each data.facets.cities as c (c)}<option>{c}</option>{/each}
			</select>
		</label>
		<label>
			Ниша
			<select name="category" value={data.filter.category ?? ''} onchange={submit}>
				<option value="">Все</option>
				{#each data.facets.categories as c (c)}<option>{c}</option>{/each}
			</select>
		</label>
		<label>
			Сайт
			<select name="site" value={data.filter.site ?? ''} onchange={submit}>
				<option value="">Все</option>
				<option value="bad">Плохой сайт (балл от {data.filter.threshold})</option>
				<option value="with">Есть сайт</option>
				<option value="without">Сайта нет или не указан</option>
				{#each Object.entries(SITE_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
			</select>
		</label>
		<label>
			Этап
			<select name="status" value={data.filter.status ?? ''} onchange={submit}>
				<option value="">Все</option>
				<option value="active">В работе</option>
				{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
			</select>
		</label>
		<label>
			Порядок
			<select name="sort" value={data.filter.sort ?? 'score'} onchange={submit}>
				<option value="score">Сначала худшие сайты</option>
				<option value="next">По дате контакта</option>
				<option value="recent">Недавно изменённые</option>
			</select>
		</label>
		<button>Показать</button>
		{#if page.url.search}<a class="button secondary" href="/leads">Сбросить</a>{/if}
		<a class="button secondary" href="/leads/export.csv{page.url.search}" download title="Выгрузить этот список для Excel">CSV</a>
	</form>

	{#if data.leads.length}
		<div class="card table-card">
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th class="pick">
								<input type="checkbox" checked={allSelected} onchange={toggleAll} aria-label="Выбрать всех на странице" />
							</th>
							<th>Бизнес</th>
							<th>Контакты</th>
							<th>Сайт</th>
							<th>Балл</th>
							<th>Этап</th>
							<th>Связаться</th>
						</tr>
					</thead>
					<tbody>
						{#each data.leads as l (l.id)}
							<tr class:picked={selected.has(l.id)}>
								<td class="pick">
									<input type="checkbox" checked={selected.has(l.id)} onchange={() => toggle(l.id)} aria-label="Выбрать {l.name}" />
								</td>
								<td>
									<a class="name" href="/leads/{l.id}">{l.name}</a>
									<div class="muted small">{[l.category, l.city, l.address].filter(Boolean).join(' · ')}</div>
								</td>
								<td class="small">
									{#if l.phone}<div><a href="tel:{l.phone.replace(/[^\d+]/g, '')}">{l.phone}</a></div>{/if}
									{#if l.email}<div><a href="mailto:{l.email}">{l.email}</a></div>{/if}
									{#if !l.phone && !l.email}<span class="muted">—</span>{/if}
								</td>
								<td class="small">
									{#if l.website}
										<div><a href={l.website} target="_blank" rel="noreferrer noopener">{host(l.website)}</a></div>
									{/if}
									{#if l.site_status !== 'checked'}
										<span class="badge {SITE_CLS[l.site_status]}">{SITE_STATUSES[l.site_status]}</span>
									{/if}
									{#each l.problems as p (p.code)}<div class="muted problem">{p.text}</div>{/each}
								</td>
								<td>
									{#if l.score !== null}
										<span class="score {scoreCls(l.score)}" title="Чем выше, тем хуже сайт">{l.score}</span>
									{/if}
								</td>
								<td><span class="badge {l.status === 'new' ? '' : 'ok'}">{LEAD_STATUSES[l.status]}</span></td>
								<td class="small nowrap">
									{#if l.next_contact_at}
										<span class:overdue={daysFromToday(l.next_contact_at) < 0}>{dayLabel(l.next_contact_at)}</span>
									{:else}<span class="muted">—</span>{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>

		{#if form && 'bulkDone' in form}<p class="notice">Готово: {form.bulkDone}</p>{/if}
		{#if form && 'bulkError' in form}<p class="notice error">{form.bulkError}</p>{/if}

		{#if selected.size}
			<form
				class="card bulk"
				method="post"
				action="?/bulk"
				use:enhance={() =>
					({ result, update }) => {
						if (result.type === 'success') selected.clear();
						return update();
					}}
			>
				{#each [...selected] as id (id)}<input type="hidden" name="id" value={id} />{/each}
				<strong>Выбрано: {selected.size}</strong>
				<span class="group">
					<select name="status" bind:value={bulkStatus} aria-label="Этап">
						<option value="">Этап…</option>
						{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
					</select>
					<button class="secondary" name="op" value="status" disabled={!bulkStatus}>Сменить</button>
				</span>
				<span class="group">
					<input type="date" name="next_contact" bind:value={bulkNext} aria-label="Дата контакта" />
					<button class="secondary" name="op" value="next" disabled={!bulkNext}>Связаться</button>
				</span>
				<button class="secondary" name="op" value="recheck">Перепроверить сайты</button>
				{#if data.filter.excluded}
					<button class="secondary" name="op" value="include">Вернуть в работу</button>
				{:else}
					<button class="secondary" name="op" value="exclude">Не наш клиент</button>
				{/if}
				<button type="button" class="link" onclick={() => selected.clear()}>Снять выбор</button>
			</form>
		{/if}

		{#if pages > 1}
			<nav class="pager">
				{#if data.filter.page > 1}<a class="button secondary" href={pageHref(data.filter.page - 1)}>← Назад</a>{/if}
				<span class="muted">Страница {data.filter.page} из {pages}</span>
				{#if data.filter.page < pages}<a class="button secondary" href={pageHref(data.filter.page + 1)}>Дальше →</a>{/if}
			</nav>
		{/if}
	{:else}
		<div class="card empty">
			{#if page.url.search}
				Ничего не нашлось — попробуйте ослабить фильтры.
			{:else}
				Лидов пока нет. <a href="/">Запустите поиск</a> или <a href="/import">добавьте вручную</a>.
			{/if}
		</div>
	{/if}
</div>

<style>
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: end;
		padding: 16px;
	}
	.filters label:not(.grow) {
		flex: 0 1 180px;
	}
	.table-card {
		padding: 0;
		overflow: hidden;
	}
	.name {
		font-weight: 600;
		color: var(--text);
	}
	.nowrap {
		white-space: nowrap;
	}
	.overdue {
		color: var(--danger);
		font-weight: 600;
	}
	.problem {
		font-size: 12px;
		line-height: 1.35;
		margin-top: 2px;
	}
	.pick {
		width: 1%;
		padding-right: 0;
	}
	.pick input {
		width: 18px;
		height: 18px;
		margin: 0;
	}
	tr.picked td {
		background: var(--accent-soft);
	}
	.bulk {
		position: sticky;
		bottom: 12px;
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		gap: 10px 16px;
		align-items: center;
		padding: 12px 16px;
		box-shadow: 0 6px 24px rgb(0 0 0 / 0.18);
	}
	.bulk .group {
		display: flex;
		gap: 6px;
	}
	.bulk select,
	.bulk input[type='date'] {
		width: auto;
	}
	.pager {
		display: flex;
		gap: 16px;
		align-items: center;
		justify-content: center;
	}
	.empty {
		text-align: center;
		padding: 40px 20px;
		color: var(--muted);
	}
</style>

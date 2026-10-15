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

	// Лид в панели справа: по клику на строку, иначе первый в списке.
	let currentId = $state<number | null>(null);
	const current = $derived(data.leads.find((l) => l.id === currentId) ?? data.leads[0]);
	function pickRow(e: MouseEvent, id: number) {
		if ((e.target as HTMLElement).closest('a, input, button, label')) return;
		currentId = id;
	}

	const pages = $derived(Math.max(1, Math.ceil(data.total / data.pageSize)));

	function pageHref(n: number) {
		const p = new URLSearchParams(page.url.search);
		p.set('page', String(n));
		return '?' + p;
	}
	// Текст поиска приходит из поля в шапке; чип с ним снимает только этот фильтр.
	const q = $derived(data.filter.q ?? '');
	const withoutQ = $derived.by(() => {
		const p = new URLSearchParams(page.url.search);
		p.delete('q');
		p.delete('page');
		return '/leads' + (p.size ? '?' + p : '');
	});

	const SITE_CLS: Record<string, string> = { pending: 'warn', none: 'bad', unknown: '', checked: 'ok', error: '' };
	const scoreCls = (s: number) => (s >= data.filter.threshold ? 'bad' : s >= data.filter.threshold / 2 ? 'warn' : 'ok');
	const stageCls = (s: string) => (s === 'new' ? '' : s === 'won' ? 'ok' : s === 'lost' ? 'bad' : 'acc');

	const n = (v: number | null) => v ?? 0;
	const tel = (phone: string) => 'tel:' + phone.replace(/[^\d+]/g, '');
	const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
	const submit = (e: Event) => (e.currentTarget as HTMLSelectElement).form?.requestSubmit();
</script>

<div class="stack">
	<div class="head">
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
		<a class="button secondary" href="/leads/export.csv{page.url.search}" download title="Выгрузить этот список для Excel">CSV</a>
	</div>

	<div class="kpis">
		<a class="kpi" href="/leads"><b>{n(data.stats.total)}</b><span>всего лидов</span></a>
		<a class="kpi" href="/leads?site=with"><b>{n(data.stats.with_site)}</b><span>с сайтом</span></a>
		<a class="kpi bad" href="/leads?site=bad"><b>{n(data.stats.bad)}</b><span>с плохим сайтом</span></a>
		<a class="kpi hot" href="/leads?status=active&sort=next"><b>{n(data.stats.in_work)}</b><span>в работе</span></a>
	</div>

	<div class="grid">
		<div class="card panel">
			<form class="filters" method="get">
				{#if data.filter.search}<input type="hidden" name="search" value={data.filter.search} />{/if}
				{#if data.filter.excluded}<input type="hidden" name="excluded" value="only" />{/if}
				{#if q}
					<input type="hidden" name="q" value={q} />
					<a class="chip on" href={withoutQ} title="Убрать поиск">«{q}» <span aria-hidden="true">✕</span></a>
				{/if}
				<select class="chip" class:on={data.filter.city} name="city" value={data.filter.city ?? ''} onchange={submit} aria-label="Город">
					<option value="">Все города</option>
					{#each data.facets.cities as c (c)}<option>{c}</option>{/each}
				</select>
				<select
					class="chip"
					class:on={data.filter.category}
					name="category"
					value={data.filter.category ?? ''}
					onchange={submit}
					aria-label="Ниша"
				>
					<option value="">Все ниши</option>
					{#each data.facets.categories as c (c)}<option>{c}</option>{/each}
				</select>
				<select class="chip" class:on={data.filter.site} name="site" value={data.filter.site ?? ''} onchange={submit} aria-label="Сайт">
					<option value="">Сайт: любой</option>
					<option value="bad">Плохой сайт (балл от {data.filter.threshold})</option>
					<option value="with">Есть сайт</option>
					<option value="without">Сайта нет или не указан</option>
					{#each Object.entries(SITE_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
				</select>
				<select class="chip" class:on={data.filter.status} name="status" value={data.filter.status ?? ''} onchange={submit} aria-label="Этап">
					<option value="">Этап: любой</option>
					<option value="active">В работе</option>
					{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
				</select>
				<select class="chip" name="sort" value={data.filter.sort ?? 'score'} onchange={submit} aria-label="Порядок">
					<option value="score">Сначала худшие</option>
					<option value="next">По дате контакта</option>
					<option value="recent">Недавно изменённые</option>
				</select>
				{#if page.url.search}<a class="reset small" href="/leads">Сбросить</a>{/if}
				<noscript><button>Показать</button></noscript>
			</form>

			{#if data.leads.length}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th class="pick">
									<input type="checkbox" checked={allSelected} onchange={toggleAll} aria-label="Выбрать всех на странице" />
								</th>
								<th>Балл</th>
								<th>Бизнес</th>
								<th>Сайт</th>
								<th>Этап</th>
								<th>Связаться</th>
							</tr>
						</thead>
						<tbody>
							{#each data.leads as l (l.id)}
								<tr class:picked={selected.has(l.id)} class:sel={current?.id === l.id} onclick={(e) => pickRow(e, l.id)}>
									<td class="pick">
										<input type="checkbox" checked={selected.has(l.id)} onchange={() => toggle(l.id)} aria-label="Выбрать {l.name}" />
									</td>
									<td>
										{#if l.score !== null}
											<span class="score {scoreCls(l.score)}" title="Чем выше, тем хуже сайт">{l.score}</span>
										{:else}<span class="muted">—</span>{/if}
									</td>
									<td>
										<a class="name" href="/leads/{l.id}">{l.name}</a>
										<div class="muted small">{[l.category, l.city].filter(Boolean).join(' · ')}</div>
										{#if l.phone}<div class="mono small muted">{l.phone}</div>{/if}
									</td>
									<td class="small">
										{#if l.website}
											<div><a class="mono" href={l.website} target="_blank" rel="noreferrer noopener">{host(l.website)}</a></div>
										{/if}
										{#if l.site_status !== 'checked'}
											<span class="badge {SITE_CLS[l.site_status]}">{SITE_STATUSES[l.site_status]}</span>
										{/if}
										{#each l.problems.slice(0, 1) as p (p.code)}<div class="muted problem">{p.text}</div>{/each}
									</td>
									<td><span class="badge {stageCls(l.status)}">{LEAD_STATUSES[l.status]}</span></td>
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
			{:else}
				<div class="empty">
					{#if page.url.search}
						Ничего не нашлось — попробуйте ослабить фильтры.
					{:else}
						Лидов пока нет. <a href="/#new">Запустите поиск</a> или <a href="/import">добавьте вручную</a>.
					{/if}
				</div>
			{/if}
		</div>

		{#if current}
			<aside class="card drawer">
				<span class="badge {stageCls(current.status)}">{LEAD_STATUSES[current.status]}</span>
				<h2><a href="/leads/{current.id}">{current.name}</a></h2>
				<div class="muted small">{[current.category, current.city].filter(Boolean).join(' · ')}</div>
				{#if current.score !== null}
					<div class="big">
						<b class={scoreCls(current.score)}>{current.score}</b>
						<span class="muted small">баллов из 100<br />чем больше — тем хуже сайт</span>
					</div>
				{/if}
				<dl>
					{#if current.website}
						<dt>Сайт</dt>
						<dd><a class="mono" href={current.website} target="_blank" rel="noreferrer noopener">{host(current.website)}</a></dd>
					{/if}
					{#if current.problems.length}
						<dt>Проблемы</dt>
						<dd>{#each current.problems as p (p.code)}<div>{p.text}</div>{/each}</dd>
					{/if}
					{#if current.phone}<dt>Телефон</dt><dd class="mono">{current.phone}</dd>{/if}
					{#if current.email}<dt>Почта</dt><dd class="mono">{current.email}</dd>{/if}
					{#if current.address}<dt>Адрес</dt><dd>{current.address}</dd>{/if}
					<dt>Связаться</dt>
					<dd>
						{#if current.next_contact_at}
							<span class:overdue={daysFromToday(current.next_contact_at) < 0}>{dayLabel(current.next_contact_at)}</span>
						{:else}<span class="muted">не назначено</span>{/if}
					</dd>
				</dl>
				<div class="acts">
					{#if current.phone}<a class="button" href={tel(current.phone)}>Позвонить</a>{/if}
					{#if current.email}<a class="button secondary" href="mailto:{current.email}">Письмо</a>{/if}
					{#if current.score !== null}
						<a class="button secondary" href="/leads/{current.id}/audit.pdf" target="_blank">PDF-аудит</a>
					{/if}
					<a class="button secondary" href="/leads/{current.id}">Карточка</a>
				</div>
			</aside>
		{/if}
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
			<span class="muted mono small">{data.filter.page} / {pages}</span>
			{#if data.filter.page < pages}<a class="button secondary" href={pageHref(data.filter.page + 1)}>Дальше →</a>{/if}
		</nav>
	{/if}
</div>

<style>
	.head {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 16px;
	}
	.head p {
		margin: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		gap: 16px;
		align-items: start;
	}
	.panel {
		padding: 0;
		overflow: hidden;
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	.filters a.chip:hover {
		text-decoration: none;
	}
	.reset {
		margin-left: 4px;
	}
	tbody tr {
		cursor: pointer;
	}
	td {
		vertical-align: middle;
	}
	tr.sel td {
		background: var(--accent-soft);
	}
	tr.sel td:first-child {
		box-shadow: inset 3px 0 0 var(--accent);
	}
	tr.picked td {
		background: var(--surface-2);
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

	.drawer {
		position: sticky;
		top: 136px;
		padding: 22px;
	}
	.drawer h2 {
		margin: 8px 0 2px;
		font-size: 20px;
		line-height: 1.25;
		letter-spacing: -0.01em;
	}
	.drawer h2 a {
		color: var(--text);
	}
	.big {
		display: flex;
		align-items: end;
		gap: 12px;
		margin-top: 16px;
	}
	.big b {
		font: 700 64px/1 var(--font-num);
		letter-spacing: -0.04em;
	}
	.big b.bad {
		color: var(--danger);
	}
	.big b.warn {
		color: var(--warn);
	}
	.big b.ok {
		color: var(--ok);
	}
	.big span {
		padding-bottom: 8px;
		line-height: 1.35;
	}
	dl {
		display: grid;
		grid-template-columns: 84px 1fr;
		gap: 8px 12px;
		margin: 18px 0;
		font-size: 14px;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.acts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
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
		box-shadow: 0 10px 40px rgb(0 0 0 / 0.35);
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
		padding: 48px 20px;
		color: var(--muted);
	}

	@media (max-width: 1100px) {
		.grid {
			grid-template-columns: 1fr;
		}
		.drawer {
			display: none;
		}
		tbody tr {
			cursor: default;
		}
		tr.sel td {
			background: none;
		}
		tr.sel td:first-child {
			box-shadow: none;
		}
	}
</style>

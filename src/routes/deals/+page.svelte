<script lang="ts">
	import { enhance } from '$app/forms';
	import { LEAD_STATUSES } from '#lib/constants.js';
	import { dayLabel, daysFromToday } from '#lib/dates.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const TABS = $derived([
		{ id: 'check', label: 'Проверить', n: data.counts.check, dot: data.counts.important > 0 },
		{ id: 'open', label: 'Открытые', n: data.counts.open, dot: false },
		{ id: 'closed', label: 'Закрытые', n: data.counts.won + data.counts.lost, dot: false }
	]);
	const fmt = (t: number) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
	const tel = (p: string) => p.replace(/[^\d+]/g, '');
	const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
	const siteKinds = ['unreachable', 'check_failed'];
	const won = $derived(data.closed.filter((l) => l.status === 'won'));
	const lost = $derived(data.closed.filter((l) => l.status === 'lost'));
	const closedBlocks = $derived([
		{ title: 'Договор', items: won, cls: 'ok' },
		{ title: 'Отказ', items: lost, cls: 'bad' }
	]);
	const rate = $derived(
		data.counts.won + data.counts.lost ? Math.round((data.counts.won / (data.counts.won + data.counts.lost)) * 100) : null
	);
</script>

<svelte:head><title>Сделки — Moneysearch</title></svelte:head>

<div class="stack">
	<div>
		<h1>Сделки</h1>
		<p class="muted">
			В работе {data.counts.open} · договоров {data.counts.won} · отказов {data.counts.lost}{rate !== null
				? ` · доля договоров ${rate}%`
				: ''}
		</p>
	</div>

	<nav class="tabs" aria-label="Разделы">
		{#each TABS as t (t.id)}
			<a href="?tab={t.id}" class:active={data.tab === t.id} aria-current={data.tab === t.id ? 'page' : undefined}>
				{t.label}
				<span class="n">{t.n}</span>
				{#if t.dot}<span class="dot" title="Есть важное"></span>{/if}
			</a>
		{/each}
	</nav>

	{#if data.tab === 'check'}
		{#each data.groups as g (g.kind)}
			<section class="card" class:important={g.important}>
				<h2>
					{#if g.important}<span class="dot" aria-hidden="true"></span>{/if}
					{g.label} · {g.leads.length}
				</h2>
				<p class="small muted">{g.hint}</p>
				<ul class="list">
					{#each g.leads as l (l.id)}
						<li>
							<div class="main">
								<a class="name" href="/leads/{l.id}">{l.name}</a>
								<div class="small muted">
									{LEAD_STATUSES[l.status]}
									{#if l.phone}· <a href="tel:{tel(l.phone)}">{l.phone}</a>{/if}
									{#if siteKinds.includes(g.kind) && l.website}
										· <a href={l.website} target="_blank" rel="noreferrer noopener">{host(l.website)}</a>
									{/if}
								</div>
							</div>
							{#if l.next_contact_at}
								<span class="badge" class:bad={daysFromToday(l.next_contact_at) < 0}>{dayLabel(l.next_contact_at)}</span>
							{:else if g.kind === 'stale' && l.last_contact_at}
								<span class="badge">касание {fmt(l.last_contact_at)}</span>
							{/if}
							{#if siteKinds.includes(g.kind)}
								<form method="post" action="?/recheck" use:enhance>
									<input type="hidden" name="id" value={l.id} />
									<button class="secondary small-btn">Перепроверить</button>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{:else}
			<div class="card empty">Всё в порядке — проверять нечего.</div>
		{/each}
	{:else if data.tab === 'open'}
		{#if data.open.length}
			<section class="card">
				<ul class="list">
					{#each data.open as l (l.id)}
						<li>
							<div class="main">
								<a class="name" href="/leads/{l.id}">{l.name}</a>
								<div class="small muted">
									{[l.category, l.city].filter(Boolean).join(' · ')} · на этапе с {fmt(l.stage_at)}
								</div>
							</div>
							<span class="badge ok">{LEAD_STATUSES[l.status]}</span>
							{#if l.next_contact_at}
								<span class="badge" class:bad={daysFromToday(l.next_contact_at) < 0}>{dayLabel(l.next_contact_at)}</span>
							{:else}
								<span class="badge warn">без даты</span>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{:else}
			<div class="card empty">В работе пока никого. Напишите первым из <a href="/today">списка на сегодня</a>.</div>
		{/if}
	{:else}
		{#each closedBlocks as block (block.title)}
			<section class="card">
				<h2>{block.title} · {block.items.length}</h2>
				{#if block.items.length}
					<ul class="list">
						{#each block.items as l (l.id)}
							<li>
								<div class="main">
									<a class="name" href="/leads/{l.id}">{l.name}</a>
									<div class="small muted">
										{[l.category, l.city].filter(Boolean).join(' · ')}{l.notes ? ` · ${l.notes.slice(0, 120)}` : ''}
									</div>
								</div>
								<span class="badge {block.cls}">{fmt(l.stage_at)}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="muted">Пока нет.</p>
				{/if}
			</section>
		{/each}
	{/if}
</div>

<style>
	.tabs {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.tabs a {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 8px 14px;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		font-weight: 600;
	}
	.tabs a:hover {
		text-decoration: none;
		border-color: var(--accent);
	}
	.tabs a.active {
		color: var(--text);
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.n {
		font-weight: 500;
	}
	.dot {
		display: inline-block;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--danger);
		flex: none;
	}
	h2 .dot {
		margin-right: 4px;
		vertical-align: middle;
	}
	section.important {
		border-color: var(--danger);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.list li {
		display: flex;
		gap: 10px;
		align-items: center;
		flex-wrap: wrap;
		padding: 10px 0;
		border-bottom: 1px solid var(--border);
	}
	.list li:last-child {
		border-bottom: none;
	}
	.main {
		flex: 1 1 220px;
		min-width: 0;
	}
	.name {
		font-weight: 600;
		color: var(--text);
	}
	h2 + .small {
		margin-top: -8px;
	}
	.small-btn {
		padding: 4px 10px;
		font-size: 13px;
	}
	.empty {
		text-align: center;
		padding: 40px 20px;
		color: var(--muted);
	}
</style>

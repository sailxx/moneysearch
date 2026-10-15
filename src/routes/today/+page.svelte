<script lang="ts">
	import { LEAD_STATUSES } from '#lib/constants.js';
	import { dayLabel, daysFromToday } from '#lib/dates.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const STAGES = Object.entries(LEAD_STATUSES) as [keyof typeof LEAD_STATUSES, string][];
	const scoreCls = (s: number) => (s >= data.threshold ? 'bad' : s >= data.threshold / 2 ? 'warn' : 'ok');
	const today = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<svelte:head><title>Сегодня — Moneysearch</title></svelte:head>

<div class="stack">
	<div>
		<h1>Сегодня</h1>
		<p class="muted">{today}</p>
	</div>

	<nav class="pipeline">
		{#each STAGES as [k, label] (k)}
			<a class="card stage" href="/leads?status={k}&sort=next">
				<b>{data.pipeline[k]}</b>
				<span>{label}</span>
			</a>
		{/each}
	</nav>

	<section class="card">
		<h2>Связаться сегодня {data.due.length ? `· ${data.due.length}` : ''}</h2>
		{#if data.due.length}
			<ul class="list">
				{#each data.due as l (l.id)}
					<li>
						<div class="main">
							<a class="name" href="/leads/{l.id}">{l.name}</a>
							<div class="small muted">{[l.category, l.city].filter(Boolean).join(' · ')} · {LEAD_STATUSES[l.status]}</div>
						</div>
						{#if l.phone}<a class="small" href="tel:{l.phone.replace(/[^\d+]/g, '')}">{l.phone}</a>{/if}
						<span class="badge" class:bad={daysFromToday(l.next_contact_at!) < 0}>{dayLabel(l.next_contact_at!)}</span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">На сегодня контактов не запланировано.</p>
		{/if}
	</section>

	<section class="card">
		<h2>Кому написать первым</h2>
		<p class="small muted">Новые лиды с самым плохим сайтом, которым ещё не писали.</p>
		{#if data.fresh.length}
			<ul class="list">
				{#each data.fresh as l (l.id)}
					<li>
						<div class="main">
							<a class="name" href="/leads/{l.id}">{l.name}</a>
							<div class="small muted">{l.problems.map((p) => p.text).join(' · ')}</div>
						</div>
						{#if l.phone}<a class="small" href="tel:{l.phone.replace(/[^\d+]/g, '')}">{l.phone}</a>{/if}
						{#if l.score !== null}<span class="score {scoreCls(l.score)}">{l.score}</span>{/if}
					</li>
				{/each}
			</ul>
			<p class="small"><a href="/leads?site=bad&status=new">Все новые с плохим сайтом →</a></p>
		{:else}
			<p class="muted">Пока нет — дождитесь проверки сайтов или <a href="/">найдите новые бизнесы</a>.</p>
		{/if}
	</section>
</div>

<style>
	.pipeline {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
		gap: 8px;
	}
	.stage {
		display: grid;
		padding: 14px 18px;
		color: var(--text);
	}
	.stage:hover {
		text-decoration: none;
		background: var(--surface-2);
	}
	.stage b {
		font: 600 28px/1.2 var(--font-num);
		letter-spacing: -0.03em;
	}
	.stage span {
		font-size: 13px;
		color: var(--muted);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.list li {
		display: flex;
		gap: 12px;
		align-items: center;
		padding: 10px 0;
		border-bottom: 1px solid var(--border);
	}
	.list li:last-child {
		border-bottom: none;
	}
	.main {
		flex: 1;
		min-width: 0;
	}
	.name {
		font-weight: 600;
		color: var(--text);
	}
	h2 + .small {
		margin-top: -8px;
	}
</style>

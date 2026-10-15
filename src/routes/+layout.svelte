<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { loadTheme, setMode, theme } from '#lib/theme.svelte.js';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const NAV = [
		{ href: '/today', label: 'Сегодня' },
		{ href: '/', label: 'Поиск' },
		{ href: '/leads', label: 'Лиды' },
		{ href: '/deals', label: 'Сделки' },
		{ href: '/import', label: 'Добавить' },
		{ href: '/settings', label: 'Настройки' }
	];

	onMount(loadTheme);

	const active = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);

	// Быстрый поиск по лидам: Ctrl+K (или /) ставит курсор в поле.
	let find: HTMLInputElement | undefined = $state();
	function onkeydown(e: KeyboardEvent) {
		const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]');
		if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
			e.preventDefault();
			find?.focus();
			find?.select();
		}
	}
	const q = $derived(page.url.pathname === '/leads' ? (page.url.searchParams.get('q') ?? '') : '');
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Moneysearch</title>
</svelte:head>

<svelte:window {onkeydown} />

{#if data.user}
	<header>
		<div class="top">
			<div class="inner">
				<a class="brand" href="/today">Money<span>search</span></a>
				<form class="find" method="get" action="/leads" role="search">
					<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
					<input bind:this={find} name="q" value={q} placeholder="Найти бизнес, телефон, сайт…" aria-label="Поиск по лидам" />
					<kbd>Ctrl K</kbd>
				</form>
				<a class="button new" href="/#new"><span aria-hidden="true">+</span> Новый поиск</a>
				{#if !data.user.local}
					<span class="muted small email">{data.user.email}</span>
					<form method="post" action="/auth/logout">
						<button class="link small">Выйти</button>
					</form>
				{/if}
				<button
					class="round plain"
					onclick={() => setMode(theme.mode === 'dark' ? 'light' : 'dark')}
					title={theme.mode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
					aria-label={theme.mode === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
				>
					{#if theme.mode === 'dark'}
						<svg viewBox="0 0 24 24" aria-hidden="true"
							><circle cx="12" cy="12" r="4.5" /><path
								d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
							/></svg
						>
					{:else}
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
					{/if}
				</button>
			</div>
		</div>
		<nav class="inner">
			{#each NAV as item (item.href)}
				<a href={item.href} class:on={active(item.href)}
					>{item.label}{#if item.href === '/today' && data.due}<span class="due">{data.due}</span>{/if}{#if item.href === '/deals' && data.important}<span
							class="dot"
							title="Есть важное: {data.important}"
						></span>{/if}</a
				>
			{/each}
		</nav>
	</header>
{/if}

<main>
	{@render children()}
</main>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 10;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		backdrop-filter: blur(16px);
	}
	.top {
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}
	.inner {
		max-width: 1240px;
		margin: 0 auto;
		padding: 0 20px;
	}
	.top .inner {
		display: flex;
		align-items: center;
		gap: 16px;
		height: 64px;
	}
	.brand {
		font-weight: 800;
		font-size: 18px;
		color: var(--text);
		letter-spacing: -0.02em;
		flex: none;
	}
	.brand span {
		color: var(--accent);
	}
	.brand:hover {
		text-decoration: none;
	}
	.find {
		flex: 1;
		max-width: 560px;
		margin: 0 auto;
		position: relative;
		display: flex;
		align-items: center;
	}
	.find svg {
		position: absolute;
		left: 16px;
		width: 18px;
		height: 18px;
		color: var(--muted);
		pointer-events: none;
	}
	.find input {
		height: 42px;
		border-radius: 999px;
		padding: 0 72px 0 44px;
	}
	.find kbd {
		position: absolute;
		right: 12px;
		font: 12px var(--font-num);
		padding: 2px 7px;
		border-radius: 6px;
		background: var(--surface-3, var(--surface));
		color: var(--muted);
		pointer-events: none;
	}
	.find input:focus + kbd {
		display: none;
	}
	.new span {
		font-size: 18px;
		line-height: 1;
	}
	.email {
		max-width: 180px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.round {
		width: 40px;
		height: 40px;
		padding: 0;
		flex: none;
		background: var(--surface-2);
		color: var(--text);
	}
	.round:hover {
		color: var(--accent);
	}
	svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	nav {
		display: flex;
		gap: 4px;
		padding-top: 12px;
		padding-bottom: 8px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	nav a {
		color: var(--muted);
		padding: 8px 14px;
		border-radius: 999px;
		font-weight: 500;
		white-space: nowrap;
	}
	nav a:hover {
		color: var(--text);
		text-decoration: none;
	}
	nav a.on {
		color: var(--text);
		background: var(--surface-2);
	}
	.due {
		display: inline-block;
		margin-left: 6px;
		min-width: 18px;
		padding: 0 6px;
		border-radius: 999px;
		background: var(--danger);
		color: #fff;
		font: 700 11px/18px var(--font-num);
		text-align: center;
	}
	.dot {
		display: inline-block;
		width: 8px;
		height: 8px;
		margin-left: 6px;
		border-radius: 50%;
		background: var(--danger);
		vertical-align: 2px;
	}
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 16px 20px 64px;
	}
	@media (max-width: 760px) {
		.top .inner {
			gap: 10px;
		}
		.find kbd,
		.email {
			display: none;
		}
		.find input {
			padding-right: 14px;
		}
		.new {
			padding: 0;
			width: 40px;
			height: 40px;
			font-size: 0;
		}
		.new span {
			font-size: 22px;
		}
	}
</style>

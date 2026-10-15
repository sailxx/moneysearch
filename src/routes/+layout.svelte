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
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Moneysearch</title>
</svelte:head>

{#if data.user}
	<header>
		<div class="inner">
			<a class="brand" href="/">Money<span>search</span></a>
			<nav>
				{#each NAV as item (item.href)}
					<a href={item.href} class:active={active(item.href)}
						>{item.label}{#if item.href === '/today' && data.due}<span class="due">{data.due}</span>{/if}{#if item.href === '/deals' && data.important}<span
								class="dot"
								title="Есть важное: {data.important}"
							></span>{/if}</a
					>
				{/each}
			</nav>
			<div class="user small">
				{#if data.user.local}
					<span class="muted" title="Открыто прямо с этого ПК — вход не нужен">Этот ПК</span>
				{:else}
					<span class="muted">{data.user.email}</span>
					<form method="post" action="/auth/logout">
						<button class="link">Выйти</button>
					</form>
				{/if}
				<button
					class="mode plain"
					onclick={() => setMode(theme.mode === 'dark' ? 'light' : 'dark')}
					title={theme.mode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
					aria-label={theme.mode === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
				>
					{#if theme.mode === 'dark'}
						<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
							><circle cx="12" cy="12" r="4.5" /><path
								d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
							/></svg
						>
					{:else}
						<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
							><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg
						>
					{/if}
				</button>
			</div>
		</div>
	</header>
{/if}

<main>
	{@render children()}
</main>

<style>
	header {
		background: var(--surface);
		border-bottom: 1px solid var(--border);
		position: sticky;
		top: 0;
		z-index: 10;
	}
	.inner {
		max-width: 1200px;
		margin: 0 auto;
		padding: 0 16px;
		display: flex;
		align-items: center;
		gap: 24px;
		min-height: 56px;
		flex-wrap: wrap;
	}
	.brand {
		font-weight: 800;
		font-size: 18px;
		color: var(--text);
		letter-spacing: -0.02em;
	}
	.brand span {
		color: var(--accent);
	}
	.brand:hover {
		text-decoration: none;
	}
	nav {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
	}
	nav a {
		color: var(--muted);
		padding: 6px 10px;
		border-radius: 8px;
		font-weight: 500;
	}
	nav a:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	nav a.active {
		color: var(--text);
		background: var(--surface-2);
	}
	.due {
		display: inline-block;
		margin-left: 6px;
		min-width: 18px;
		padding: 0 5px;
		border-radius: 999px;
		background: var(--danger);
		color: #fff;
		font-size: 11px;
		font-weight: 700;
		line-height: 18px;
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
	.user {
		margin-left: auto;
		display: flex;
		gap: 12px;
		align-items: center;
	}
	.mode {
		width: 36px;
		height: 36px;
		padding: 0;
		background: var(--surface-2);
		color: var(--text);
		border: 1px solid var(--border);
	}
	.mode:hover {
		color: var(--accent);
	}
	.mode svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	main {
		max-width: 1200px;
		margin: 0 auto;
		padding: 24px 16px 64px;
	}
</style>

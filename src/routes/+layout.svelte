<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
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
	main {
		max-width: 1200px;
		margin: 0 auto;
		padding: 24px 16px 64px;
	}
</style>

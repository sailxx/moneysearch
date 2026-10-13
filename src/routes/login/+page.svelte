<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Вход — Moneysearch</title></svelte:head>

<div class="wrap">
	<div class="card stack box">
		<div class="brand">Money<span>search</span></div>
		{#if data.ready}
			<p class="muted">Войдите, чтобы продолжить.</p>
			{#if data.error}<p class="notice error">{data.error}</p>{/if}
			<a class="button" href="/auth/google">Войти через Google</a>
		{:else}
			<p class="notice warn">
				Вход через Google ещё не настроен. Откройте Moneysearch на самом ПК, где он запущен, и заполните «Настройки».
			</p>
		{/if}
	</div>
</div>

<style>
	.wrap {
		min-height: 70vh;
		display: grid;
		place-items: center;
	}
	.box {
		width: 100%;
		max-width: 380px;
		text-align: center;
		padding: 32px 24px;
	}
	.brand {
		font-weight: 800;
		font-size: 26px;
		letter-spacing: -0.02em;
	}
	.brand span {
		color: var(--accent);
	}
	.button {
		width: 100%;
	}
</style>

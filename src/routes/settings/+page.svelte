<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const s = $derived(data.settings);
</script>

<div class="stack narrow">
	<div>
		<h1>Настройки</h1>
		<p class="muted">Ключи хранятся только в базе на этом ПК.</p>
	</div>

	<form class="card stack" method="post" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
		<h2>Вход через Google</h2>
		<p class="small muted">
			Нужен, чтобы открывать Moneysearch не с этого ПК (через Cloudflare Tunnel). С самого ПК сервис открывается без входа.
		</p>
		<ol class="small steps">
			<li>
				<a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer noopener">Google Cloud → Credentials</a>
				→ Create credentials → OAuth client ID → Web application. Карта не нужна.
			</li>
			<li>В «Authorized redirect URIs» добавьте: <code>{data.redirectUri}</code></li>
			<li>Скопируйте сюда Client ID и Client secret.</li>
		</ol>
		<label>Client ID <input name="google_client_id" value={s.google_client_id} autocomplete="off" /></label>
		<label>
			Client secret
			<input
				name="google_client_secret"
				type="password"
				autocomplete="new-password"
				placeholder={data.hasSecret ? 'сохранён — оставьте пустым, чтобы не менять' : ''}
			/>
		</label>
		<label>
			Кому разрешён вход
			<input name="allowed_email" value={s.allowed_email} placeholder="you@gmail.com" />
			<span class="small">Почты Google через запятую.</span>
		</label>
		<label>
			Адрес сервиса снаружи
			<input name="public_url" value={s.public_url} placeholder="https://moneysearch.example.ru" />
			<span class="small">Адрес из Cloudflare Tunnel. Пока туннеля нет — оставьте пустым.</span>
		</label>

		{#if form?.error}<p class="notice error">{form.error}</p>{/if}
		{#if form?.saved}<p class="notice">Сохранено</p>{/if}
		<div><button>Сохранить</button></div>
	</form>

	<section class="card">
		<h2>Источники бизнесов</h2>
		<p class="small muted">
			Сейчас подключён OpenStreetMap — бесплатно и без ключей. Плюс ручное добавление и импорт CSV.
		</p>
	</section>
</div>

<style>
	.narrow {
		max-width: 720px;
	}
	.steps {
		margin: 0;
		padding-left: 20px;
		color: var(--muted);
	}
	.steps li + li {
		margin-top: 4px;
	}
	code {
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: 4px;
		color: var(--text);
		word-break: break-all;
	}
</style>

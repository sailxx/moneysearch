<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const s = $derived(data.settings);
</script>

<div class="stack narrow">
	<div>
		<h1>Настройки</h1>
		<p class="muted">Всё хранится только в базе на этом ПК.</p>
	</div>

	<form class="card stack" method="post" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
		<input type="hidden" name="section" value="studio" />
		<h2>Студия</h2>
		<p class="small muted">Подставляется в письма, сценарии звонков и PDF-аудит.</p>
		<div class="two">
			<label>Название студии <input name="studio_name" value={s.studio_name} placeholder="ARHITECTOR AI" /></label>
			<label>Сайт студии <input name="studio_site" value={s.studio_site} placeholder="example.ru" /></label>
		</div>
		<label>Ваше имя <input name="sender_name" value={s.sender_name} placeholder="Как подписываться в письмах" /></label>
		<label>
			Контакты
			<textarea name="sender_contacts" rows="3" placeholder={'Telegram: @username\nТелефон: +7 …'}>{s.sender_contacts}</textarea>
		</label>
		<label>
			Предложение
			<input name="offer" value={s.offer} placeholder="Лендинг — от 7 900 ₽, от 5 дней." />
			<span class="small">Цена и сроки одной фразой.</span>
		</label>
		{#if form?.saved === 'studio'}<p class="notice">Сохранено</p>{/if}
		<div><button>Сохранить</button></div>
	</form>

	<form class="card stack" method="post" action="?/templates" use:enhance={() => ({ update }) => update({ reset: false })}>
		<h2>Шаблоны обращений</h2>
		<details class="small vars">
			<summary>Переменные для шаблонов</summary>
			<dl>
				{#each Object.entries(data.variables) as [k, v] (k)}
					<dt><code>{'{{' + k + '}}'}</code></dt>
					<dd>{v}</dd>
				{/each}
			</dl>
		</details>
		{#each data.templates as t (t.key)}
			<label>
				<span class="tpl-head">
					{t.title}
					{#if !t.isDefault}
						<button class="link small" name="reset" value={t.key}>вернуть стандартный</button>
					{/if}
				</span>
				{#if t.key === 'tpl_subject'}
					<input name={t.key} value={t.value} />
				{:else}
					<textarea name={t.key} rows={t.key === 'tpl_message' ? 3 : t.key === 'tpl_call' ? 16 : 12}>{t.value}</textarea>
				{/if}
			</label>
		{/each}
		{#if form?.saved === 'templates'}<p class="notice">Сохранено</p>{/if}
		<div><button>Сохранить шаблоны</button></div>
	</form>

	<form class="card stack" method="post" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
		<input type="hidden" name="section" value="main" />
		<h2>Проверка сайтов</h2>
		<label>
			Порог «плохого» сайта
			<input name="bad_threshold" value={s.bad_threshold} inputmode="numeric" placeholder={String(data.defaultThreshold)} />
			<span class="small">Балл от 0 до 100: чем выше, тем хуже сайт. С этого балла лид попадает в «Плохой сайт».</span>
		</label>
		<label>
			Ключ Google PageSpeed <span class="small">(необязательно)</span>
			<input name="pagespeed_key" value={s.pagespeed_key} autocomplete="off" />
			<span class="small">
				Добавляет к проверке оценку скорости от Google. Бесплатно и без карты:
				<a href="https://developers.google.com/speed/docs/insights/v5/get-started#APIKey" target="_blank" rel="noreferrer noopener"
					>получить ключ</a
				>. Без ключа скорость меряет сам Moneysearch.
			</span>
		</label>

		<h2 class="section">Вход через Google</h2>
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
		{#if form?.saved === 'main'}<p class="notice">Сохранено</p>{/if}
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
	.tpl-head {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.vars summary {
		cursor: pointer;
		color: var(--accent);
	}
	.vars dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 12px;
		margin: 8px 0 0;
	}
	.vars dd {
		margin: 0;
		color: var(--muted);
	}
	textarea {
		font-family: inherit;
		line-height: 1.45;
	}
	h2.section {
		margin-top: 28px;
		padding-top: 20px;
		border-top: 1px solid var(--border);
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

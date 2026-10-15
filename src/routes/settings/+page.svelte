<script lang="ts">
	import { enhance } from '$app/forms';
	import { ACCENTS, setAccent, setMode, theme } from '#lib/theme.svelte.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const s = $derived(data.settings);

	let copied = $state(false);
	async function copy(text: string) {
		await navigator.clipboard.writeText(text);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}
</script>

<div class="stack narrow">
	<div>
		<h1>Настройки</h1>
		<p class="muted">Всё хранится только в базе на этом ПК.</p>
	</div>

	<section class="card stack">
		<h2>Оформление</h2>
		<p class="small muted">Запоминается в этом браузере. Режим можно переключать и кнопкой справа сверху.</p>
		<div class="two">
			<div class="pick" role="radiogroup" aria-label="Режим">
				<span class="small muted">Режим</span>
				<div class="seg">
					<button class="plain" class:on={theme.mode === 'dark'} role="radio" aria-checked={theme.mode === 'dark'} onclick={() => setMode('dark')}>Тёмный</button>
					<button class="plain" class:on={theme.mode === 'light'} role="radio" aria-checked={theme.mode === 'light'} onclick={() => setMode('light')}>Светлый</button>
				</div>
			</div>
			<div class="pick" role="radiogroup" aria-label="Акцент">
				<span class="small muted">Акцент</span>
				<div class="seg">
					{#each ACCENTS as a (a.id)}
						<button class="plain" class:on={theme.accent === a.id} role="radio" aria-checked={theme.accent === a.id} onclick={() => setAccent(a.id)}
							><span class="swatch {a.id}"></span>{a.label}</button
						>
					{/each}
				</div>
			</div>
		</div>
	</section>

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

	<form class="card stack" method="post" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
		<input type="hidden" name="section" value="sheets" />
		<h2>Google Таблица</h2>
		<p class="small muted">Moneysearch сам выгружает лиды в вашу таблицу. Ключи Google и карта не нужны.</p>
		<ol class="small steps">
			<li>Создайте Google Таблицу → «Расширения» → «Apps Script».</li>
			<li>
				Замените весь код на этот и сохраните:
				<button type="button" class="link small" onclick={() => copy(data.sheets.code)}>{copied ? 'скопировано' : 'скопировать код'}</button>
			</li>
			<li>«Развернуть» → «Новое развёртывание» → тип «Веб-приложение», доступ «Все» → «Развернуть», разрешите доступ.</li>
			<li>Скопируйте «URL веб-приложения» сюда.</li>
		</ol>
		<details class="small">
			<summary>Показать код</summary>
			<pre>{data.sheets.code}</pre>
		</details>
		<label>
			URL веб-приложения
			<input name="sheets_url" value={s.sheets_url} placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" />
		</label>
		<label class="check"><input type="checkbox" name="sheets_auto" checked={s.sheets_auto === '1'} /> Выгружать автоматически раз в 10 минут, если были изменения</label>
		{#if data.sheets.syncedAt}<p class="small muted">Последняя выгрузка: {new Date(data.sheets.syncedAt).toLocaleString('ru-RU')}</p>{/if}
		{#if data.sheets.lastError}<p class="notice error small">Автовыгрузка: {data.sheets.lastError}</p>{/if}
		{#if form && 'sheetsError' in form}<p class="notice error">{form.sheetsError}</p>{/if}
		{#if form?.saved === 'sheets'}<p class="notice">{form && 'synced' in form ? `Выгружено строк: ${form.synced}` : 'Сохранено'}</p>{/if}
		<div class="row">
			<button>Сохранить</button>
			<button class="secondary" formaction="?/sheetsSync" disabled={!s.sheets_url}>Выгрузить сейчас</button>
		</div>
	</form>

	<form class="card stack" method="post" action="?/save" use:enhance={() => ({ update }) => update({ reset: false })}>
		<input type="hidden" name="section" value="ai" />
		<h2>Локальный ИИ</h2>
		<p class="small muted">
			Бесплатная модель на этом ПК через Ollama: оценивает внешний вид сайтов по скриншотам и переписывает письма живее.
			На ноутбуке без видеокарты — около 1–2 минут на сайт, поэтому оценивает только сайты, похожие на плохие.
		</p>
		<p class="small">
			{#if !data.ai.status.running}
				<span class="badge bad">Ollama не запущена</span>
			{:else if !data.ai.status.hasModel}
				<span class="badge warn">Ollama работает, модели {data.ai.model} нет</span>
			{:else}
				<span class="badge ok">Готово: {data.ai.model}</span>
			{/if}
		</p>
		{#if !data.ai.status.hasModel}
			<ol class="small steps">
				<li>Установите Ollama: <a href="https://ollama.com/download/windows" target="_blank" rel="noreferrer noopener">ollama.com/download</a> — или командой <code>winget install Ollama.Ollama</code>.</li>
				<li>Скачайте модель (около 3 ГБ): <code>ollama pull {data.ai.model}</code></li>
			</ol>
		{/if}
		<div class="two">
			<label>Адрес Ollama <input name="ai_url" value={s.ai_url} placeholder={data.ai.defaultUrl} /></label>
			<label>Модель <input name="ai_model" value={s.ai_model} placeholder={data.ai.defaultModel} /></label>
		</div>
		<label class="check"><input type="checkbox" name="ai_enabled" checked={s.ai_enabled === '1'} /> Оценивать дизайн сайтов в фоне</label>
		{#if form?.saved === 'ai'}<p class="notice">Сохранено</p>{/if}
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
	.pick {
		display: grid;
		gap: 6px;
	}
	.seg {
		display: flex;
		gap: 4px;
		padding: 4px;
		border-radius: 999px;
		background: var(--surface-2);
	}
	.seg button {
		flex: 1;
		background: none;
		color: var(--muted);
		padding: 6px 12px;
	}
	.seg button.on {
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow);
	}
	.swatch {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	.swatch.orange {
		background: #ff9533;
	}
	.swatch.green {
		background: #34d17a;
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
	.check {
		display: flex;
		gap: 8px;
		align-items: center;
		color: var(--text);
		font-size: 14px;
	}
	pre {
		background: var(--surface-2);
		padding: 12px;
		border-radius: 8px;
		overflow-x: auto;
		font-size: 12px;
		line-height: 1.4;
	}
	code {
		background: var(--surface-2);
		padding: 1px 6px;
		border-radius: 4px;
		color: var(--text);
		word-break: break-all;
	}
</style>

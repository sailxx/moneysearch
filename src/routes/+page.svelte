<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let busy = $state(false);

	const labelOf = (id: string | null) => data.categories.find((c) => c.id === id)?.label;
	const running = $derived(data.searches.some((s) => s.status === 'queued' || s.status === 'running'));
	const checking = $derived(!data.checker.paused && data.checker.queued > 0);

	// Пока идёт поиск или проверка сайтов, обновляем страницу.
	$effect(() => {
		if (!running && !checking) return;
		const t = setInterval(() => invalidateAll(), running ? 2000 : 5000);
		return () => clearInterval(t);
	});

	const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

	const STATUS = {
		queued: { text: 'в очереди', cls: '' },
		running: { text: 'ищу…', cls: 'warn' },
		done: { text: 'готово', cls: 'ok' },
		error: { text: 'ошибка', cls: 'bad' }
	} as const;

	const fmt = (t: number) =>
		new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
	const n = (v: number | null) => v ?? 0;
</script>

<div class="stack">
	<div>
		<h1>Поиск бизнесов</h1>
		<p class="muted">
			Ищет организации в OpenStreetMap внутри города. Найденные попадают в «Лиды», дубли склеиваются.
		</p>
	</div>

	<div class="stats">
		<a class="card stat" href="/leads"><b>{n(data.stats.total)}</b><span>всего лидов</span></a>
		<a class="card stat" href="/leads?site=with"><b>{n(data.stats.with_site)}</b><span>с сайтом</span></a>
		<a class="card stat bad" href="/leads?site=bad"><b>{n(data.stats.bad)}</b><span>с плохим сайтом</span></a>
		<a class="card stat" href="/leads?status=active&sort=next"><b>{n(data.stats.in_work)}</b><span>в работе</span></a>
	</div>

	<section class="card checker">
		<div class="grow">
			<h2>Проверка сайтов</h2>
			<p class="small muted">
				Проверено {data.checker.checked}, в очереди {data.checker.queued}{data.checker.failed
					? `, не удалось ${data.checker.failed}`
					: ''}.
				{#if data.checker.paused}
					<b>На паузе.</b>
				{:else if data.checker.current}
					Сейчас: <a href="/leads/{data.checker.current.id}">{data.checker.current.name}</a>
					<span class="muted">({host(data.checker.current.website)})</span>
				{:else if !data.checker.queued}
					Все сайты проверены.
				{/if}
			</p>
			{#if data.checker.lastError}<p class="small" style="color: var(--danger)">{data.checker.lastError}</p>{/if}
		</div>
		<div class="row">
			{#if data.checker.down}
				<form method="post" action="?/retryDown" use:enhance>
					<button class="secondary" title="Сайты бывают недоступны временно">Перепроверить неоткрывшиеся ({data.checker.down})</button>
				</form>
			{/if}
			{#if data.checker.failed}
				<form method="post" action="?/retryFailed" use:enhance><button class="secondary">Повторить неудачные</button></form>
			{/if}
			{#if data.checker.paused}
				<form method="post" action="?/resume" use:enhance><button>Продолжить</button></form>
			{:else}
				<form method="post" action="?/pause" use:enhance><button class="secondary">Пауза</button></form>
			{/if}
		</div>
	</section>

	<form
		class="card"
		method="post"
		action="?/search"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update({ reset: false });
				busy = false;
			};
		}}
	>
		<div class="row">
			<label class="grow">
				Город
				<input name="city" placeholder="Казань" required autocomplete="off" />
			</label>
			<label class="grow">
				Ниша
				<select name="category">
					<option value="">— любая, ищу по названию —</option>
					{#each data.categories as c (c.id)}
						<option value={c.id}>{c.label}</option>
					{/each}
				</select>
			</label>
			<label class="grow">
				Название содержит
				<input name="query" placeholder="необязательно, например: стомат" autocomplete="off" />
			</label>
			<button disabled={busy}>Найти</button>
		</div>
		{#if form?.error}
			<p class="notice error">{form.error}</p>
		{/if}
	</form>

	{#if data.searches.length}
		<section class="card">
			<h2>Последние поиски</h2>
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th>Когда</th>
							<th>Город</th>
							<th>Что искали</th>
							<th>Статус</th>
							<th>Найдено</th>
							<th>Новых</th>
							<th></th>
						</tr>
					</thead>
					<tbody>
						{#each data.searches as s (s.id)}
							<tr>
								<td class="muted small">{fmt(s.created_at)}</td>
								<td>{s.city}</td>
								<td>
									{labelOf(s.category) ?? ''}{s.category && s.query ? ' · ' : ''}{s.query ? `«${s.query}»` : ''}
								</td>
								<td>
									<span class="badge {STATUS[s.status].cls}">{STATUS[s.status].text}</span>
									{#if s.error}<div class="small" style="color: var(--danger)">{s.error}</div>{/if}
								</td>
								<td>{s.status === 'done' ? s.found : '—'}</td>
								<td>
									{#if s.status === 'done'}
										<a href="/leads?search={s.id}">{s.added}</a>
									{:else}—{/if}
								</td>
								<td>
									{#if s.status === 'done' || s.status === 'error'}
										<form method="post" action="?/delete" use:enhance>
											<input type="hidden" name="id" value={s.id} />
											<button class="link small" title="Убрать из истории (лиды останутся)">убрать</button>
										</form>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}
</div>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 12px;
	}
	.stat {
		display: grid;
		gap: 2px;
		padding: 16px 20px;
		color: var(--text);
	}
	.stat:hover {
		text-decoration: none;
		border-color: var(--accent);
	}
	.stat.bad b {
		color: var(--danger);
	}
	.checker {
		display: flex;
		gap: 16px;
		align-items: center;
		flex-wrap: wrap;
	}
	.checker h2 {
		margin-bottom: 4px;
	}
	.checker p {
		margin: 0;
	}
	.stat b {
		font-size: 26px;
		line-height: 1.1;
	}
	.stat span {
		color: var(--muted);
		font-size: 13px;
	}
	form.card .notice {
		margin: 12px 0 0;
	}
</style>

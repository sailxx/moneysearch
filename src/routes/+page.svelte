<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let busy = $state(false);

	const labelOf = (id: string | null) => data.categories.find((c) => c.id === id)?.label;
	const running = $derived(data.searches.some((s) => s.status === 'queued' || s.status === 'running'));

	// Пока поиск идёт, обновляем список раз в 2 секунды.
	$effect(() => {
		if (!running) return;
		const t = setInterval(() => invalidateAll(), 2000);
		return () => clearInterval(t);
	});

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
		<a class="card stat" href="/leads?site=pending"><b>{n(data.stats.pending)}</b><span>ждут проверки сайта</span></a>
		<a class="card stat" href="/leads?status=contacted"><b>{n(data.stats.in_work)}</b><span>в работе</span></a>
	</div>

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

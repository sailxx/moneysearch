<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { ACTIVITY_KINDS, LEAD_STATUSES, SITE_STATUSES, SOURCES } from '#lib/constants.js';
	import { addDays, dayInput, dayLabel, daysFromToday } from '#lib/dates.js';
	import Outreach from '#lib/components/Outreach.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const l = $derived(data.lead);

	const yandexMaps = $derived(
		'https://yandex.ru/maps/?text=' + encodeURIComponent([l.name, l.city, l.address].filter(Boolean).join(', '))
	);
	const osmLink = $derived(
		l.source === 'osm' && l.source_id ? `https://www.openstreetmap.org/${l.source_id}` : ''
	);
	const fmt = (t: number) => new Date(t).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
	const f = $derived(data.facts);
	const scoreCls = (s: number) => (s >= data.threshold ? 'bad' : s >= data.threshold / 2 ? 'warn' : 'ok');

	// Дата следующего контакта в форме касания: кнопки «завтра / через 3 дня / через неделю».
	let touchNext = $state('');
	let aiBusy = $state(false);
	const QUICK = [
		{ label: 'Завтра', days: 1 },
		{ label: '3 дня', days: 3 },
		{ label: 'Неделя', days: 7 },
		{ label: '2 недели', days: 14 }
	];

	const KIND_ICON: Record<string, string> = { call: '📞', message: '💬', email: '✉️', meeting: '🤝', note: '📝', status: '➜' };

	// Ждём результата проверки, если сайт в очереди.
	$effect(() => {
		if (l.site_status !== 'pending') return;
		const t = setInterval(() => invalidateAll(), 4000);
		return () => clearInterval(t);
	});

	const keepValues = () => ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => update({ reset: false });
</script>

<svelte:head><title>{l.name} — Moneysearch</title></svelte:head>

<!-- Поля карточки разбросаны по двум колонкам и привязаны к этой форме атрибутом form. -->
<form id="lead" method="post" action="?/save" use:enhance={keepValues}></form>

<div class="stack">
	<div>
		<a class="small" href="/leads">← Все лиды</a>
		<h1>{l.name}</h1>
		<p class="muted">
			{[l.category, l.city, l.address].filter(Boolean).join(' · ')}
		</p>
		<p class="links small">
			{#if l.phone}<a href="tel:{l.phone.replace(/[^\d+]/g, '')}">{l.phone}</a>{/if}
			<a href={yandexMaps} target="_blank" rel="noreferrer noopener">Найти в Яндекс Картах</a>
			{#if osmLink}<a href={osmLink} target="_blank" rel="noreferrer noopener">Открыть в OpenStreetMap</a>{/if}
			{#if l.website}<a href={l.website} target="_blank" rel="noreferrer noopener">Открыть сайт</a>{/if}
		</p>
		{#if page.url.searchParams.has('duplicate')}
			<p class="notice warn">Такой бизнес уже был в базе — открыл его. Пустые поля дополнены новыми данными.</p>
		{/if}
		{#if l.excluded}
			<div class="notice warn excluded">
				<span>Отсеян: {l.excluded}. Не показывается в списках и не проверяется.</span>
				<form method="post" action="?/include" use:enhance><button class="secondary">Вернуть в работу</button></form>
			</div>
		{/if}
	</div>

	<div class="grid">
		<div class="col stack">
			{#if l.website}
				<section class="card site o-site">
					<div class="site-head">
						<div>
							<h2>Сайт</h2>
							<p class="small muted">
								{#if l.site_status === 'checked' && l.checked_at}
									Проверен {fmt(l.checked_at)}{f && f.finalUrl !== l.website ? ` · открылся как ${f.finalUrl}` : ''}
								{:else if l.site_status === 'pending'}
									{l.excluded ? 'Не проверяется — лид отсеян' : `В очереди на проверку${l.check_priority ? ' — следующим' : ''}…`}
								{:else if l.site_status === 'error'}
									Не удалось проверить: {l.check_error}
								{/if}
							</p>
						</div>
						{#if l.score !== null}
							<div class="score big {scoreCls(l.score)}" title="Балл «плохости»: чем выше, тем хуже сайт">{l.score}</div>
						{/if}
						<form method="post" action="?/recheck" use:enhance>
							<button class="secondary" disabled={l.site_status === 'pending'}>Перепроверить</button>
						</form>
					</div>

					{#if data.problems.length}
						<ul class="problems">
							{#each data.problems as p (p.code + p.text)}
								<li><span class="pts">+{p.points}</span>{p.text}</li>
							{/each}
						</ul>
					{:else if l.site_status === 'checked'}
						<p class="notice">Серьёзных проблем не нашлось — сайт в порядке.</p>
					{/if}

					{#if f?.aiDesign}
						<div class="ai">
							<b>ИИ о дизайне: {f.aiDesign.score}/10.</b>
							{f.aiDesign.verdict}
							{#if f.aiDesign.notes.length}
								<ul>
									{#each f.aiDesign.notes as n, i (i)}<li>{n}</li>{/each}
								</ul>
							{/if}
						</div>
					{:else if data.aiReady && data.shots.mobile}
						<form
							method="post"
							action="?/aiReview"
							class="ai-form"
							use:enhance={() => {
								aiBusy = true;
								return async ({ update }) => {
									await update();
									aiBusy = false;
								};
							}}
						>
							<button class="secondary small-btn" disabled={aiBusy}>{aiBusy ? 'ИИ смотрит скриншоты… (1–2 мин)' : 'Оценить дизайн ИИ'}</button>
							{#if form && 'aiError' in form}<span class="small" style="color: var(--danger)">{form.aiError}</span>{/if}
						</form>
					{/if}

					{#if data.shots.mobile || data.shots.desktop}
						<div class="shots">
							{#if data.shots.mobile}
								<figure class="phone">
									<a href="/shots/{l.id}-mobile.jpg?v={l.checked_at}" target="_blank"
										><img src="/shots/{l.id}-mobile.jpg?v={l.checked_at}" alt="Сайт на телефоне" loading="lazy" /></a
									>
									<figcaption>Телефон</figcaption>
								</figure>
							{/if}
							{#if data.shots.desktop}
								<figure class="desktop">
									<a href="/shots/{l.id}-desktop.jpg?v={l.checked_at}" target="_blank"
										><img src="/shots/{l.id}-desktop.jpg?v={l.checked_at}" alt="Сайт на компьютере" loading="lazy" /></a
									>
									<figcaption>Компьютер</figcaption>
								</figure>
							{/if}
						</div>
					{/if}

					{#if f && f.status !== null && !f.socialOnly}
						<dl class="small facts">
							<dt>Загрузка</dt>
							<dd>{f.loadMs === null ? 'дольше 20 с' : `${(f.loadMs / 1000).toFixed(1)} с`}</dd>
							{#if f.psiPerformance !== null}<dt>PageSpeed</dt><dd>{f.psiPerformance} из 100</dd>{/if}
							<dt>Вес</dt>
							<dd>{(f.bytes / 1_000_000).toFixed(1)} МБ, {f.requests} запросов</dd>
							<dt>Заявки</dt>
							<dd>
								{[f.hasForm && 'форма', f.hasCta && 'кнопка действия', f.hasTelLink && 'телефон по нажатию', f.hasMessenger && 'мессенджер']
									.filter(Boolean)
									.join(', ') || 'ничего'}
							</dd>
							{#if f.generator}<dt>Платформа</dt><dd>{f.generator}</dd>{/if}
							{#if f.title}<dt>Заголовок</dt><dd>{f.title}</dd>{/if}
							{#if f.contacts && (f.contacts.emails.length || f.contacts.phones.length || f.contacts.socials.length)}
								<dt>На сайте</dt>
								<dd class="found">
									{#each f.contacts.emails as e (e)}<a href="mailto:{e}">{e}</a>{/each}
									{#each f.contacts.phones as p (p)}<a href="tel:{p.replace(/[^\d+]/g, '')}">{p}</a>{/each}
									{#each f.contacts.socials as s (s)}<a href={s} target="_blank" rel="noreferrer noopener">{s.replace(/^https:\/\//, '')}</a>{/each}
								</dd>
							{/if}
						</dl>
					{/if}
				</section>
			{/if}

			<section class="card stack o-data">
				<h2>Данные</h2>
				<label>Название <input form="lead" name="name" value={l.name} required /></label>
				<div class="two">
					<label>Ниша <input form="lead" name="category" value={l.category} /></label>
					<label>Город <input form="lead" name="city" value={l.city} /></label>
				</div>
				<label>Адрес <input form="lead" name="address" value={l.address} /></label>
				<div class="two">
					<label>Телефон <input form="lead" name="phone" value={l.phone} inputmode="tel" /></label>
					<label>Почта <input form="lead" name="email" value={l.email} type="email" /></label>
				</div>
				<label>Сайт <input form="lead" name="website" value={l.website} placeholder="example.ru" /></label>
				<label class="check">
					<input form="lead" type="checkbox" name="no_site" checked={l.site_status === 'none'} />
					Сайта точно нет (проверил сам)
				</label>
				<label>Соцсети <input form="lead" name="socials" value={l.socials} placeholder="ссылки через пробел" /></label>
				<div><button form="lead" class="secondary">Сохранить данные</button></div>
			</section>
		</div>

		<div class="col stack">
			<section class="card stack o-work">
				<h2>Работа с лидом</h2>
				<div class="two">
					<label>
						Этап
						<select form="lead" name="status" value={l.status}>
							{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
						</select>
					</label>
					<label>
						Связаться
						<input form="lead" type="date" name="next_contact" value={dayInput(l.next_contact_at)} />
					</label>
				</div>
				{#if l.next_contact_at}
					<p class="small next" class:overdue={daysFromToday(l.next_contact_at) < 0}>
						Следующий контакт: {dayLabel(l.next_contact_at)}
					</p>
				{/if}
				<label>
					Заметки
					<textarea form="lead" name="notes" rows="4" placeholder="Кто принимает решения, что важно клиенту…">{l.notes}</textarea>
				</label>
				{#if form && 'error' in form}<p class="notice error">{form.error}</p>{/if}
				{#if form && 'saved' in form}<p class="notice">Сохранено</p>{/if}
				<div class="row">
					<button form="lead">Сохранить</button>
					{#if !l.excluded}
						<form method="post" action="?/exclude" use:enhance>
							<input type="hidden" name="reason" value="не наш клиент" />
							<button class="secondary" title="Скрыть из списков и не проверять сайт">Не наш клиент</button>
						</form>
					{/if}
					<button
						form="lead"
						class="danger"
						formaction="?/delete"
						onclick={(e) => {
							if (!confirm('Удалить этого лида вместе с историей?')) e.preventDefault();
						}}>Удалить</button
					>
				</div>
			</section>

			<div class="o-outreach">
				<Outreach
					texts={data.texts}
					email={l.email}
					phone={l.phone}
					auditUrl={data.auditUrl}
					studioReady={data.studioReady}
					aiReady={data.aiReady}
				/>
			</div>

			<section class="card stack o-history">
				<h2>История</h2>
				<form
					class="stack touch"
					method="post"
					action="?/touch"
					use:enhance={() =>
						async ({ update }) => {
							await update();
							touchNext = '';
						}}
				>
					<div class="kinds">
						{#each Object.entries(ACTIVITY_KINDS).filter(([k]) => k !== 'status') as [k, v], i (k)}
							<label class="kind"><input type="radio" name="kind" value={k} checked={i === 0} />{KIND_ICON[k]} {v}</label>
						{/each}
					</div>
					<textarea name="text" rows="2" placeholder="Что обсудили, что ответили…"></textarea>
					<div class="two">
						<label>
							Новый этап
							<select name="status">
								<option value="">не менять</option>
								{#each Object.entries(LEAD_STATUSES) as [k, v] (k)}<option value={k}>{v}</option>{/each}
							</select>
						</label>
						<label>
							Следующий контакт
							<input type="date" name="next_contact" bind:value={touchNext} />
						</label>
					</div>
					<div class="row quick">
						{#each QUICK as q (q.days)}
							<button type="button" class="secondary small-btn" onclick={() => (touchNext = dayInput(addDays(q.days)))}>{q.label}</button>
						{/each}
					</div>
					{#if form && 'touchError' in form}<p class="notice error">{form.touchError}</p>{/if}
					<div><button>Записать</button></div>
				</form>

				{#if data.activities.length}
					<ol class="timeline">
						{#each data.activities as a (a.id)}
							<li class:auto={a.kind === 'status'}>
								<span class="icon">{KIND_ICON[a.kind]}</span>
								<div class="body">
									<div class="meta small muted">
										{ACTIVITY_KINDS[a.kind]} · {fmt(a.created_at)}
										<form method="post" action="?/deleteActivity" use:enhance>
											<input type="hidden" name="activity" value={a.id} />
											<button class="link small" title="Удалить запись">×</button>
										</form>
									</div>
									{#if a.text}<div class="text">{a.text}</div>{/if}
								</div>
							</li>
						{/each}
					</ol>
				{:else}
					<p class="small muted">Пока ничего. Записывайте звонки и сообщения — так видно, на чём остановились.</p>
				{/if}
			</section>

			<dl class="small meta-list o-meta">
				<dt>Сайт</dt>
				<dd>{SITE_STATUSES[l.site_status]}</dd>
				<dt>Источник</dt>
				<dd>{SOURCES[l.source] ?? l.source}</dd>
				{#if l.last_contact_at}<dt>Последний контакт</dt><dd>{fmt(l.last_contact_at)}</dd>{/if}
				<dt>Добавлен</dt>
				<dd>{fmt(l.created_at)}</dd>
				<dt>Изменён</dt>
				<dd>{fmt(l.updated_at)}</dd>
			</dl>
		</div>
	</div>
</div>

<style>
	.links {
		display: flex;
		gap: 16px;
		flex-wrap: wrap;
		margin: 4px 0 0;
	}
	.excluded {
		display: flex;
		gap: 12px;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		margin-top: 12px;
	}
	.site-head {
		display: flex;
		gap: 16px;
		align-items: center;
		flex-wrap: wrap;
	}
	.site-head > div:first-child {
		flex: 1 1 240px;
	}
	.site-head h2 {
		margin-bottom: 2px;
	}
	.site-head p {
		margin: 0;
	}
	.score.big {
		font-size: 26px;
		height: 52px;
		min-width: 64px;
		border-radius: 12px;
	}
	.problems {
		list-style: none;
		padding: 0;
		margin: 16px 0 0;
		display: grid;
		gap: 6px;
	}
	.problems li {
		display: flex;
		gap: 10px;
		align-items: baseline;
	}
	.pts {
		flex: none;
		min-width: 38px;
		font-size: 12px;
		font-weight: 700;
		color: var(--danger);
		font-variant-numeric: tabular-nums;
	}
	.ai {
		margin-top: 16px;
		padding: 12px 14px;
		border-radius: 8px;
		background: var(--surface-2);
		font-size: 14px;
	}
	.ai ul {
		margin: 6px 0 0;
		padding-left: 18px;
	}
	.ai-form {
		margin-top: 12px;
		display: flex;
		gap: 10px;
		align-items: center;
	}
	.shots {
		display: flex;
		gap: 16px;
		margin-top: 16px;
		align-items: flex-start;
		overflow-x: auto;
	}
	figure {
		margin: 0;
	}
	figure img {
		display: block;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface-2);
	}
	.phone img {
		width: 140px;
	}
	.desktop img {
		width: min(420px, 70vw);
	}
	figcaption {
		font-size: 12px;
		color: var(--muted);
		margin-top: 4px;
	}
	.facts,
	.meta-list {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 16px;
		margin: 16px 0 0;
	}
	.meta-list {
		padding: 0 4px;
		margin: 0;
	}
	.found {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 12px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 16px;
		align-items: start;
	}
	/* На узком экране — одна колонка, и работа с лидом идёт сразу после сайта. */
	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		.col {
			display: contents;
		}
		.col > :global(*) {
			margin-top: 0;
		}
		.o-site {
			order: 1;
		}
		.o-work {
			order: 2;
		}
		.o-outreach {
			order: 3;
		}
		.o-history {
			order: 4;
		}
		.o-data {
			order: 5;
		}
		.o-meta {
			order: 6;
		}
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
	.check {
		display: flex;
		gap: 8px;
		align-items: center;
		color: var(--text);
		font-size: 14px;
	}
	.next {
		margin: -4px 0 0;
		color: var(--muted);
	}
	.next.overdue {
		color: var(--danger);
		font-weight: 600;
	}
	.touch {
		padding-bottom: 16px;
		border-bottom: 1px solid var(--border);
	}
	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.kind {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		color: var(--text);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 4px 12px;
		cursor: pointer;
	}
	.kind input {
		display: none;
	}
	.kind:has(input:checked) {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
		font-weight: 600;
	}
	.quick {
		gap: 6px;
		margin-top: -8px;
	}
	.small-btn {
		font-size: 12px;
		padding: 3px 10px;
		font-weight: 500;
	}
	.timeline {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 12px;
	}
	.timeline li {
		display: flex;
		gap: 10px;
	}
	.timeline li.auto {
		opacity: 0.75;
	}
	.icon {
		flex: none;
		width: 24px;
		text-align: center;
	}
	.body {
		flex: 1;
		min-width: 0;
	}
	.meta {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.meta form {
		margin-left: auto;
	}
	.text {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>

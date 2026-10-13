<script lang="ts">
	import { enhance } from '$app/forms';

	interface Props {
		texts: { subject: string; email: string; message: string; call: string };
		email: string;
		phone: string;
		auditUrl: string | null;
		studioReady: boolean;
		aiReady: boolean;
	}
	let { texts, email, phone, auditUrl, studioReady, aiReady }: Props = $props();

	let aiBusy = $state(false);
	let aiError = $state('');
	async function aiRewrite(kind: 'email' | 'message') {
		aiBusy = true;
		aiError = '';
		try {
			const r = await fetch('/api/ai/rewrite', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ kind, text: kind === 'email' ? edited.email : edited.message })
			});
			const j = await r.json();
			if (!r.ok) throw new Error(j.message ?? 'ошибка');
			edited[kind] = j.text;
		} catch (e) {
			aiError = (e as Error).message;
		} finally {
			aiBusy = false;
		}
	}

	type Tab = 'email' | 'message' | 'call';
	const TABS: { id: Tab; label: string }[] = [
		{ id: 'email', label: 'Письмо' },
		{ id: 'message', label: 'Сообщение' },
		{ id: 'call', label: 'Звонок' }
	];
	let tab = $state<Tab>('email');

	// Тексты можно поправить перед отправкой; при обновлении данных лида — сбрасываются.
	let edited = $state({ subject: '', email: '', message: '', call: '' });
	$effect(() => {
		edited = { ...texts };
	});

	let copied = $state('');
	async function copy(text: string, what: string) {
		try {
			await navigator.clipboard.writeText(text);
			copied = what;
			setTimeout(() => (copied = ''), 1500);
		} catch {
			copied = 'не удалось';
		}
	}

	const digits = $derived(phone.replace(/\D/g, ''));
	// WhatsApp есть только у мобильных: в России это +7 9xx.
	const isMobile = $derived(/^79\d{9}$/.test(digits));
	const mailto = $derived(
		email ? `mailto:${email}?subject=${encodeURIComponent(edited.subject)}&body=${encodeURIComponent(edited.email)}` : ''
	);
	const whatsapp = $derived(isMobile ? `https://wa.me/${digits}?text=${encodeURIComponent(edited.message)}` : '');
	const telegram = $derived(`https://t.me/share/url?url=&text=${encodeURIComponent(edited.message)}`);

	const KIND: Record<Tab, string> = { email: 'email', message: 'message', call: 'call' };
	const SENT: Record<Tab, string> = { email: 'Отправил письмо', message: 'Написал сообщение', call: 'Позвонил' };
</script>

<section class="card stack outreach">
	<div class="head">
		<h2>Обращение</h2>
		{#if auditUrl}
			<div class="row audit">
				<a class="button secondary small-btn" href={auditUrl} target="_blank">Аудит</a>
				<a class="button secondary small-btn" href="{auditUrl}.pdf" download>PDF</a>
			</div>
		{/if}
	</div>
	{#if !studioReady}
		<p class="notice warn small">Заполните «Студию» в <a href="/settings">настройках</a> — имя, контакты и цену подставят в тексты.</p>
	{/if}

	<div class="tabs" role="tablist">
		{#each TABS as t (t.id)}
			<button type="button" role="tab" class="tab" class:active={tab === t.id} aria-selected={tab === t.id} onclick={() => (tab = t.id)}
				>{t.label}</button
			>
		{/each}
	</div>

	{#if tab === 'email'}
		<label>Тема <input bind:value={edited.subject} /></label>
		<textarea bind:value={edited.email} rows="14"></textarea>
		<div class="row actions">
			<button type="button" class="secondary" onclick={() => copy(`${edited.subject}\n\n${edited.email}`, 'email')}>
				{copied === 'email' ? 'Скопировано' : 'Копировать'}
			</button>
			{#if mailto}
				<a class="button secondary" href={mailto}>Открыть в почте</a>
			{:else}
				<span class="small muted">Почты нет — найдите её на сайте или в соцсетях.</span>
			{/if}
			{#if aiReady}
				<button type="button" class="secondary" disabled={aiBusy} onclick={() => aiRewrite('email')}>{aiBusy ? 'ИИ пишет… (1–2 мин)' : 'Переписать ИИ'}</button>
			{/if}
		</div>
		{#if aiError}<p class="small" style="color: var(--danger)">{aiError}</p>{/if}
	{:else if tab === 'message'}
		<textarea bind:value={edited.message} rows="6"></textarea>
		<div class="row actions">
			<button type="button" class="secondary" onclick={() => copy(edited.message, 'message')}>
				{copied === 'message' ? 'Скопировано' : 'Копировать'}
			</button>
			{#if whatsapp}<a class="button secondary" href={whatsapp} target="_blank" rel="noreferrer noopener">WhatsApp</a>{/if}
			<a class="button secondary" href={telegram} target="_blank" rel="noreferrer noopener" title="Выберите чат в Telegram">Telegram</a>
			{#if aiReady}
				<button type="button" class="secondary" disabled={aiBusy} onclick={() => aiRewrite('message')}>{aiBusy ? 'ИИ пишет…' : 'Переписать ИИ'}</button>
			{/if}
		</div>
		{#if aiError}<p class="small" style="color: var(--danger)">{aiError}</p>{/if}
		{#if !isMobile && phone}<p class="small muted">Номер городской — WhatsApp вряд ли есть. Поищите мессенджеры на сайте.</p>{/if}
	{:else}
		<textarea bind:value={edited.call} rows="18" class="script"></textarea>
		<div class="row actions">
			{#if digits}<a class="button secondary" href="tel:+{digits}">Позвонить {phone}</a>{/if}
		</div>
	{/if}

	<form method="post" action="?/sent" use:enhance class="sent">
		<input type="hidden" name="kind" value={KIND[tab]} />
		<input type="hidden" name="text" value={tab === 'email' ? `Тема: ${edited.subject}` : tab === 'message' ? edited.message : ''} />
		<button>{SENT[tab]}</button>
		<span class="small muted">— запишу в историю, поставлю этап «Написал» и напомню через 3 дня</span>
	</form>
</section>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
	}
	.head h2 {
		margin: 0;
	}
	.audit {
		gap: 6px;
	}
	.tabs {
		display: flex;
		gap: 4px;
		border-bottom: 1px solid var(--border);
	}
	.tab {
		background: none;
		color: var(--muted);
		border: none;
		border-bottom: 2px solid transparent;
		border-radius: 0;
		padding: 6px 12px;
		font-weight: 600;
	}
	.tab.active {
		color: var(--accent);
		border-bottom-color: var(--accent);
	}
	textarea {
		font-family: inherit;
		line-height: 1.5;
	}
	.script {
		font-size: 14px;
	}
	.actions {
		gap: 8px;
		align-items: center;
	}
	.small-btn {
		font-size: 12px;
		padding: 3px 10px;
		font-weight: 500;
	}
	.sent {
		display: flex;
		gap: 10px;
		align-items: center;
		flex-wrap: wrap;
		padding-top: 12px;
		border-top: 1px solid var(--border);
	}
</style>

<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const FIELD_NAMES: Record<string, string> = {
		name: 'название',
		phone: 'телефон',
		website: 'сайт',
		email: 'почта',
		address: 'адрес',
		city: 'город',
		category: 'ниша'
	};
</script>

<div class="stack">
	<div>
		<h1>Добавить бизнесы</h1>
		<p class="muted">Вручную по одному или списком из таблицы. Дубли склеиваются по сайту, телефону или названию в том же городе.</p>
	</div>

	<div class="grid">
		<form class="card stack" method="post" action="?/manual" use:enhance>
			<h2>Один бизнес</h2>
			<label>Название <input name="name" required /></label>
			<div class="two">
				<label>Город <input name="city" /></label>
				<label>Ниша <input name="category" /></label>
			</div>
			<label>Адрес <input name="address" /></label>
			<div class="two">
				<label>Телефон <input name="phone" inputmode="tel" /></label>
				<label>Почта <input name="email" type="email" /></label>
			</div>
			<label>Сайт <input name="website" placeholder="example.ru" /></label>
			{#if form?.manualError}<p class="notice error">{form.manualError}</p>{/if}
			<div><button>Добавить</button></div>
		</form>

		<form class="card stack" method="post" action="?/csv" enctype="multipart/form-data" use:enhance>
			<h2>Список из таблицы</h2>
			<p class="small muted">
				CSV из Excel или Google Таблиц. Первая строка — заголовки: «Название», «Телефон», «Сайт», «Адрес», «Город», «Ниша», «Почта». Обязателен только столбец с названием.
			</p>
			<label>Файл CSV <input type="file" name="file" accept=".csv,.tsv,.txt,text/csv" /></label>
			<label>…или вставьте строки из таблицы <textarea name="text" rows="5" placeholder={'Название\tТелефон\tСайт\nРомашка\t89001112233\tromashka.ru'}></textarea></label>
			<div class="two">
				<label>Город по умолчанию <input name="city" /></label>
				<label>Ниша по умолчанию <input name="category" /></label>
			</div>
			{#if form?.csvError}<p class="notice error">{form.csvError}</p>{/if}
			{#if form?.imported}
				<p class="notice">
					Строк: {form.imported.rows}, новых лидов: {form.imported.added}.
					Узнал столбцы: {form.imported.columns.map((c) => FIELD_NAMES[c] ?? c).join(', ')}.
					<a href="/leads?status=new">Открыть лиды →</a>
				</p>
			{/if}
			<div><button>Загрузить</button></div>
		</form>
	</div>
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		align-items: start;
	}
	@media (max-width: 800px) {
		.grid {
			grid-template-columns: 1fr;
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
</style>

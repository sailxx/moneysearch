// Рабочий запуск Moneysearch: собирает свежую версию и запускает её на 127.0.0.1:5180.
// В локальную сеть сервис не смотрит: снаружи — только через Tailscale или туннель.
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

const defaults = {
	PORT: '5180',
	HOST: '127.0.0.1',
	// Протокол и домен берём из заголовков прокси (Tailscale, Cloudflare), иначе формы не пройдут проверку origin.
	PROTOCOL_HEADER: 'x-forwarded-proto',
	HOST_HEADER: 'x-forwarded-host',
	// Импорт CSV до 20 МБ.
	BODY_SIZE_LIMIT: '25M',
	NODE_ENV: 'production'
};
for (const [k, v] of Object.entries(defaults)) process.env[k] ??= v;

if (!process.argv.includes('--no-build')) {
	execSync('npm run build', { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } });
}

const { handler } = await import(pathToFileURL(resolve('build/handler.js')).href);

createServer((req, res) => {
	// Без заголовка прокси adapter-node считает протокол https — а с этого ПК сервис открывают по http.
	req.headers['x-forwarded-proto'] ??= 'http';
	handler(req, res, () => {
		res.statusCode = 404;
		res.end('Not found');
	});
}).listen(Number(process.env.PORT), process.env.HOST, () => {
	console.log(`Moneysearch: http://localhost:${process.env.PORT}`);
});

// Рабочий запуск Moneysearch: собирает свежую версию и запускает её на 127.0.0.1:5180.
// Снаружи сервис доступен только через Cloudflare Tunnel, в локальную сеть он не смотрит.
import { execSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

const defaults = {
	PORT: '5180',
	HOST: '127.0.0.1',
	// Туннель присылает исходный протокол в X-Forwarded-Proto — без него формы по https не пройдут проверку origin.
	PROTOCOL_HEADER: 'x-forwarded-proto',
	// Импорт CSV до 20 МБ.
	BODY_SIZE_LIMIT: '25M',
	NODE_ENV: 'production'
};
for (const [k, v] of Object.entries(defaults)) process.env[k] ??= v;

if (!process.argv.includes('--no-build')) {
	execSync('npm run build', { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } });
}
console.log(`Moneysearch: http://localhost:${process.env.PORT}`);
await import(pathToFileURL(resolve('build/index.js')).href);

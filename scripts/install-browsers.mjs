// Ставит браузер для проверки сайтов в папку проекта .browsers:
// её видит сервер, даже если запущен из терминала с ограниченным доступом к AppData.
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('.browsers');
execSync('npx playwright install chromium-headless-shell', { stdio: 'inherit', env: process.env });

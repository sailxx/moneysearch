// Генерирует иконки приложения из tools/icon/icon.svg (руками PNG/ICO не править):
//   node tools/icon/build.mjs
// → static/icons/*.png (PWA, Android), static/favicon.ico, tools/icon/moneysearch.ico (ярлык Windows),
//   src/lib/assets/favicon.svg. Рендерит браузер из .browsers (npm run browsers).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(root, '.browsers');
const { chromium } = await import('playwright');

const svg = readFileSync(resolve(root, 'tools/icon/icon.svg'), 'utf8');
// Квадрат без скругления: Android и iOS сами обрезают иконку по своей маске.
const square = svg.replaceAll('rx="112"', 'rx="0"').replace(/<rect[^>]*rx="110\.5"[^>]*\/>/, '');
// Maskable: знак в безопасной зоне (центральные 80%).
const maskable = square.replace('<g id="mark">', '<g id="mark" transform="translate(256 256) scale(0.78) translate(-256 -256)">');

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(source, size) {
	await page.setViewportSize({ width: size, height: size });
	await page.setContent(
		`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`
	);
	return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

// ICO из PNG-кадров (Windows Vista+ читает PNG внутри ICO).
function ico(frames) {
	const head = Buffer.alloc(6 + 16 * frames.length);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(frames.length, 4);
	let offset = head.length;
	frames.forEach(({ size, data }, i) => {
		const e = 6 + 16 * i;
		head.writeUInt8(size >= 256 ? 0 : size, e);
		head.writeUInt8(size >= 256 ? 0 : size, e + 1);
		head.writeUInt16LE(1, e + 4);
		head.writeUInt16LE(32, e + 6);
		head.writeUInt32LE(data.length, e + 8);
		head.writeUInt32LE(offset, e + 12);
		offset += data.length;
	});
	return Buffer.concat([head, ...frames.map((f) => f.data)]);
}

const out = (p) => (mkdirSync(dirname(resolve(root, p)), { recursive: true }), resolve(root, p));

for (const size of [192, 512]) writeFileSync(out(`static/icons/icon-${size}.png`), await png(svg, size));
writeFileSync(out('static/icons/maskable-512.png'), await png(maskable, 512));
writeFileSync(out('static/icons/apple-touch-icon.png'), await png(square, 180));

const frames = [];
for (const size of [16, 24, 32, 48, 64, 128, 256]) frames.push({ size, data: await png(svg, size) });
writeFileSync(out('tools/icon/moneysearch.ico'), ico(frames));
writeFileSync(out('static/favicon.ico'), ico(frames.filter((f) => f.size <= 48)));
writeFileSync(out('src/lib/assets/favicon.svg'), svg);

await browser.close();
console.log('Иконки готовы.');

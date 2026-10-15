// Плашки README в стиле bakatkin-prod.ru: светло-серый фон, чёрный плотный гротеск, контурные «таблетки», красный акцент.
// Без градиентов и свечений. Шрифт Golos Text (урезается под текст).
// Запуск: cd tools/readme && npm install && node build.mjs  → assets/readme/*.svg
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createKit } from './kit.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(DIR, '../../assets/readme');
const K = createKit({
  golos: path.join(DIR, '.font/golos.ttf'),
  mono: path.join(DIR, '.font/jbmono.ttf'),
  accent: { hi: '#111', grad: ['#111', '#111'], on: '#fff', glow: '#111', btn: ['#111', '#111'] },
});
const { T, lines, wrap, fitText, fitSize, width, one } = K;

const BG = '#F2F2F2', INK = '#111111', MUTED = '#767676', LINE = '#C9C9C9', RED = '#E5241B';

// плоская плашка: фон, рамка, шрифты
const flat = (w, h, label, body) => (fg, fm) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label.replace(/"/g, '&quot;')}">
<style>${K.fontCss(fg, fm)}
svg{fill:${INK}}</style>
<rect width="${w}" height="${h}" rx="24" fill="${BG}"/>
${body}
</svg>
`;

// контурная «таблетка» с плюсом, как «запись на консультацию»
function pill(x, y, text, { plus = true } = {}) {
  const w = Math.round(width(text, 15, 600) + (plus ? 62 : 40));
  const s = `<rect x="${x + .5}" y="${y + .5}" width="${w}" height="40" rx="14" fill="#fff" stroke="${LINE}"/>
<text x="${x + 20}" y="${y + 25.5}" font-size="15" font-weight="600" letter-spacing="-.2">${T(text)}</text>` +
    (plus ? `<path d="M${x + w - 24} ${y + 14}v12M${x + w - 30} ${y + 20}h12" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>` : '');
  return { s, w };
}

function hero() {
  const W = 880;
  let b = `<text x="40" y="52" font-size="16" font-weight="700" letter-spacing="-.2">${T('M-SEARCH')}</text>`;
  b += `<text x="840" y="52" font-size="14" font-weight="500" text-anchor="end" fill="${MUTED}">${T('личный сервис · бесплатно · локально')}</text>`;
  b += pill(40, 92, 'поиск клиентов').s;
  // красный «чат»-пузырь с описанием
  const ls = wrap('Находит бизнесы с плохим сайтом и ведёт каждого до договора.', 290, 15, 500);
  const bh = ls.length * 20 + 28;
  b += `<path d="M520 ${92} h300 a14 14 0 0 1 14 14 v${bh - 14} a14 14 0 0 1 -14 14 h-262 l-22 14 v-14 h-16 a14 14 0 0 1 -14 -14 v${-(bh - 14)} a14 14 0 0 1 14 -14z" fill="${RED}" transform="translate(0 0)"/>`;
  b += lines(540, 92 + 31, ls, { size: 15, weight: 500, lh: 20, fill: '#fff' });
  const ts = fitSize(['MONEYSEARCH'], 800, 160, 500, { ls: -6 });
  b += `<text x="34" y="${92 + bh + 14 + ts * 0.74}" font-size="${ts}" font-weight="500" letter-spacing="-${(ts * 0.045).toFixed(1)}">${T('MONEYSEARCH')}</text>`;
  const H = Math.round(92 + bh + 14 + ts * 0.74 + 40);
  return flat(W, H, 'Moneysearch — находит бизнесы с плохим сайтом и ведёт каждого до договора', b);
}

const STEPS = [
  ['01', 'ПОИСК', 'Бизнесы с карт по городу и нише'],
  ['02', 'ПРОВЕРКА', 'Скорость, адаптив, заявки: балл 0–100'],
  ['03', 'CRM', 'Этапы, касания, напоминания'],
  ['04', 'ПИСЬМО', 'Текст и PDF-аудит под клиента'],
];
function steps() {
  const CW = 194, GAP = 8, H = 150;
  let b = '';
  STEPS.forEach(([n, t, d], i) => {
    const x = 40 + i * (CW + GAP);
    b += `<rect x="${x}" y="24" width="${CW}" height="${H - 24}" rx="16" fill="#fff"/>
<text x="${x + 20}" y="54" font-size="13" font-weight="600" fill="${RED}">${T(n)}</text>
${fitText(x + 20, 92, t, CW - 40, { size: 28, weight: 600, spacing: -1.2, fill: INK })}
${lines(x + 20, 114, wrap(d, CW - 40, 13, 500), { size: 13, weight: 500, lh: 17, fill: MUTED })}`;
  });
  return flat(880, H + 24, STEPS.map((s) => s[1]).join(', '), b);
}

const FACTS = [['0 ₽', 'Без платных подписок и ключей'], ['ПК', 'Работает на твоём компьютере'], ['30+', 'Готовых ниш для поиска']];
function facts() {
  const CW = 261, GAP = 8, H = 118;
  let b = '';
  FACTS.forEach(([v, d], i) => {
    const x = 40 + i * (CW + GAP);
    b += `<rect x="${x + .5}" y="24.5" width="${CW}" height="${H - 24}" rx="16" fill="none" stroke="${LINE}"/>
${fitText(x + 20, 76, v, CW - 40, { size: 38, weight: 600, spacing: -1.6, fill: INK })}
${fitText(x + 20, 100, d, CW - 40, { size: 13, weight: 500, fill: MUTED })}`;
  });
  return flat(880, H + 24, FACTS.map((f) => f[1]).join(', '), b);
}

const FEATS = [
  ['Без дублей', 'Одна компания — одна карточка'],
  ['Оценка сайта', 'Балл 0–100 и снимки с телефона'],
  ['Без госучреждений', 'Поликлиники и школы отсеиваются'],
  ['Контакты', 'Почты и соцсети берутся с сайта'],
  ['Сделки', 'Что просрочено и кому писать'],
  ['Таблицы', 'Выгрузка в Excel и Google Таблицы'],
  ['С телефона', 'Открывается как приложение'],
  ['PDF-аудит', 'Разбор сайта для клиента'],
];
function feats() {
  const CW = 194, GAP = 8, CH = 104;
  let b = '';
  FEATS.forEach(([t, d], i) => {
    const x = 40 + (i % 4) * (CW + GAP), y = 24 + Math.floor(i / 4) * (CH + GAP);
    b += `<rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="16" fill="#fff"/>
${fitText(x + 20, y + 40, t, CW - 40, { size: 19, weight: 600, spacing: -.6, fill: INK })}
${lines(x + 20, y + 62, wrap(d, CW - 40, 13, 500), { size: 13, weight: 500, lh: 17, fill: MUTED })}`;
  });
  return flat(880, 24 + 2 * CH + GAP + 24, 'Возможности: ' + FEATS.map((f) => f[0]).join(', '), b);
}

// красная кнопка на всю ширину: раскрывает раздел «Запуск»
function run() {
  const W = 880;
  const b = `<rect x="40" y="0" width="800" height="72" rx="20" fill="${RED}"/>
<text x="68" y="45" font-size="26" font-weight="600" letter-spacing="-.8" fill="#fff">${T('ЗАПУСК')}</text>
<path d="M800 24v24M788 36h24" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
  return (fg, fm) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="72" viewBox="0 0 ${W} 72" role="img" aria-label="Запуск">
<style>${K.fontCss(fg, fm)}</style>
${b}
</svg>
`;
}

await K.build(OUT, { ru: () => ({ 'hero.svg': hero(), 'steps.svg': steps(), 'facts.svg': facts(), 'features.svg': feats(), 'run.svg': run() }) });

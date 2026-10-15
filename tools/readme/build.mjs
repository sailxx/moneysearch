// Плашки README: чёрный фон, зелёный акцент приложения (#2fb565), Golos Text и JetBrains Mono.
// Запуск: cd tools/readme && npm install && node build.mjs  → assets/readme/*.svg
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createKit } from './kit.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(DIR, '../../assets/readme');
const G = '#2FB565';
const K = createKit({
  golos: path.join(DIR, '.font/golos.ttf'),
  mono: path.join(DIR, '.font/jbmono.ttf'),
  accent: { hi: G, grad: ['#8CF0B3', G], on: '#06210F', glow: G, glowOpacity: 0.16, glow2: '#A6F23A', btn: ['#52D985', '#25A055'] },
});
const { P, T, card, chip, lines, wrap, fitText, delay, svg } = K;

function hero() {
  let b = `<g class="r">${chip(40, 40, 'Личный сервис · бесплатно · локально').s}</g>`;
  b += `<g class="r" ${delay(1)}>${lines(40, 128, [K.one('Moneysearch')], { size: 48, weight: 800, lh: 54, spacing: '-1.4' })}</g>`;
  b += `<g class="r" ${delay(2)}>${lines(40, 172, wrap('Находит бизнесы с плохим сайтом и ведёт каждого до договора.', 520, 18, 500), { size: 18, weight: 500, lh: 28, fill: P.muted })}</g>`;
  // кольцо оценки сайта
  b += `<g class="r" ${delay(3)}><ellipse cx="740" cy="120" rx="150" ry="120" fill="url(#g1)"/><g transform="translate(740 116)">
<circle r="62" fill="none" stroke="#1d1d1d" stroke-width="12"/><g transform="rotate(-90)"><circle class="arc" r="62" fill="none" stroke="url(#tg)" stroke-width="12" stroke-linecap="round"/></g>
<text class="m" y="6" text-anchor="middle" font-size="34" font-weight="700" letter-spacing="-1">${T('84')}</text>
<text class="m" y="92" text-anchor="middle" font-size="9" font-weight="600" letter-spacing="1.4" fill="${P.dim}">${T('ЧЕМ ВЫШЕ, ТЕМ ХУЖЕ САЙТ')}</text></g></g>`;
  const css = '.arc{stroke-dasharray:390;stroke-dashoffset:62;animation:fill 1.8s cubic-bezier(.2,.8,.2,1) .4s backwards}@keyframes fill{from{stroke-dashoffset:390}}@media (prefers-reduced-motion:reduce){.arc{animation:none}}';
  return svg(880, 248, 'Moneysearch — находит бизнесы с плохим сайтом и ведёт каждого до договора', b + `<style>${css}</style>`);
}

// четыре шага в ряд
const STEPS = [
  ['01', 'Поиск', 'Бизнесы из OSM по городу и нише'],
  ['02', 'Проверка', 'Скорость, адаптив, заявки: балл 0–100'],
  ['03', 'CRM', 'Этапы, касания, напоминания'],
  ['04', 'Письмо', 'Текст и PDF-аудит под клиента'],
];
function steps() {
  const CW = 194, GAP = 8, H = 112;
  let b = '';
  STEPS.forEach(([n, t, d], i) => {
    const x = 40 + i * (CW + GAP);
    b += `<g class="r" ${delay(i)}>${card(x, 24, CW, H)}<text class="m" x="${x + 18}" y="56" font-size="12" font-weight="600" letter-spacing="1.2" fill="${G}">${T(n)}</text>
${fitText(x + 18, 82, t, CW - 36, { size: 17, weight: 700 })}
${lines(x + 18, 104, wrap(d, CW - 36, 12.5, 500), { size: 12.5, weight: 500, lh: 16, fill: P.muted })}</g>`;
  });
  return svg(880, H + 48, STEPS.map((s) => s[1]).join(', '), b);
}

// три факта
const FACTS = [['0 ₽', 'Без платных API и подписок'], ['ПК', 'Всё хранится у тебя, в SQLite'], ['OSM', 'Открытые данные и локальный ИИ']];
function facts() {
  const CW = 261, GAP = 8, H = 100;
  let b = '';
  FACTS.forEach(([v, d], i) => {
    const x = 40 + i * (CW + GAP);
    b += `<g class="r" ${delay(i)}>${card(x, 24, CW, H)}<text class="m" x="${x + 18}" y="56" font-size="24" font-weight="700" letter-spacing="-1" fill="url(#tg)">${T(v)}</text>
${fitText(x + 18, 80, d, CW - 36, { size: 13, weight: 500, fill: P.muted })}</g>`;
  });
  return svg(880, H + 48, FACTS.map((f) => f[1]).join(', '), b);
}

await K.build(OUT, { ru: () => ({ 'hero.svg': hero(), 'steps.svg': steps(), 'facts.svg': facts() }) });

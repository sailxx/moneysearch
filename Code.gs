/**
 * Лиды: бизнесы с плохим сайтом → Google Таблица.
 *
 * 1. Ищет бизнесы через Google Places API (New) по запросам с листа «Запросы».
 * 2. Проверяет каждый сайт: открывается ли, HTTPS, адаптив, © год, устаревшие
 *    технологии, PageSpeed (моб.), SEO — и ставит «балл плохости» 0–100.
 * 3. Лист «Плохие сайты» сам показывает всех, у кого балл ≥ порога.
 *
 * Проверка идёт в фоне триггером каждые 5 минут, пока очередь не опустеет.
 */

const SHEET = { settings: 'Настройки', queries: 'Запросы', biz: 'Бизнесы', bad: 'Плохие сайты' };

const HEAD = ['Place ID', 'Название', 'Категория', 'Адрес', 'Телефон', 'Рейтинг', 'Отзывов',
  'Google Maps', 'Сайт', 'Запрос', 'Статус', 'Балл', 'Проблемы', 'PageSpeed (моб.)', 'Проверено'];
const COL = {};
HEAD.forEach((h, i) => COL[h] = i + 1);

const SETTINGS = [
  { k: 'threshold', label: 'Порог «плохого» сайта (балл 0–100)', def: 30 },
  { k: 'noSite', label: 'Добавлять бизнесы без сайта (да/нет)', def: 'да' },
  { k: 'lang', label: 'Язык результатов', def: 'ru' },
  { k: 'region', label: 'Код страны, напр. RU, KZ, US (можно пусто)', def: '' },
  { k: 'batch', label: 'Сайтов за один проход', def: 5 },
];

const ST = { queued: 'в очереди', done: 'проверен', noSite: 'нет сайта', error: 'ошибка' };
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Mobile Safari/537.36';
const RUN_MS = 4 * 60 * 1000; // лимит Apps Script — 6 минут, оставляем запас

const PLACES_FIELDS = ['id', 'displayName', 'formattedAddress', 'nationalPhoneNumber',
  'internationalPhoneNumber', 'websiteUri', 'rating', 'userRatingCount', 'googleMapsUri',
  'primaryTypeDisplayName', 'businessStatus'].map(f => 'places.' + f).join(',') + ',nextPageToken';

// «Сайт», который на деле соцсеть, мессенджер или карточка в каталоге.
const SOCIAL_HOST = /(^|\.)(instagram\.com|facebook\.com|fb\.com|vk\.com|vk\.ru|ok\.ru|t\.me|telegram\.me|wa\.me|whatsapp\.com|taplink\.cc|taplink\.ws|linktr\.ee|youtube\.com|tiktok\.com|business\.site|2gis\.[a-z]+|yandex\.[a-z]+|google\.com|avito\.ru|profi\.ru|yell\.ru|zoon\.ru)$/i;
// Бесплатные поддомены конструкторов и хостингов.
const FREE_HOST = /(\.(wixsite\.com|tilda\.ws|ucoz\.(ru|net|com|ua)|narod\.ru|blogspot\.com|wordpress\.com|weebly\.com|jimdosite\.com|jimdofree\.com|nethouse\.ru|webflow\.io|squarespace\.com|github\.io|netlify\.app|vercel\.app|ukit\.me|mya5\.ru|okis\.ru|turbo\.site|wix\.com)|^sites\.google\.com)$/i;

// ---------- Меню ----------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🔎 Лиды')
    .addItem('1. Подготовить таблицу', 'setup')
    .addItem('2. Указать API-ключ', 'setApiKey')
    .addSeparator()
    .addItem('Собрать бизнесы по запросам', 'collectBusinesses')
    .addItem('Проверить сайты сейчас', 'checkSites')
    .addItem('Остановить фоновую проверку', 'stopChecking')
    .addSeparator()
    .addItem('Перепроверить строки с ошибкой', 'requeueErrors')
    .addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActive();

  const st = sheet_(SHEET.settings);
  if (st.getLastRow() < 2) {
    st.getRange(1, 1, 1, 2).setValues([['Параметр', 'Значение']]).setFontWeight('bold');
    st.getRange(2, 1, SETTINGS.length, 2).setValues(SETTINGS.map(s => [s.label, s.def]));
    st.autoResizeColumn(1);
  }
  const thrRow = 2 + SETTINGS.findIndex(s => s.k === 'threshold');
  ss.setNamedRange('THRESHOLD', st.getRange(thrRow, 2));

  const qs = sheet_(SHEET.queries);
  if (qs.getLastRow() < 1) {
    qs.getRange(1, 1, 1, 2).setValues([['Запрос (ниша + город/район)', 'Результат']]).setFontWeight('bold');
    qs.getRange(2, 1, 3, 1).setValues([['стоматология Казань'], ['автосервис Казань Советский район'], ['салон красоты Казань']]);
    qs.setColumnWidth(1, 320).setColumnWidth(2, 220).setFrozenRows(1);
  }

  const biz = sheet_(SHEET.biz);
  if (biz.getLastRow() < 1) {
    biz.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    biz.setFrozenRows(1);
    biz.getRange('A:A').setNumberFormat('@');
    biz.getRange(1, COL['Телефон'], biz.getMaxRows(), 1).setNumberFormat('@');
    biz.getRange(1, COL['Проверено'], biz.getMaxRows(), 1).setNumberFormat('dd.mm.yyyy hh:mm');
    biz.hideColumns(COL['Place ID']);
    biz.setColumnWidth(COL['Название'], 220).setColumnWidth(COL['Проблемы'], 420);
    const score = biz.getRange(2, COL['Балл'], biz.getMaxRows() - 1, 1);
    biz.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule()
      .setGradientMinpointWithValue('#b7e1cd', SpreadsheetApp.InterpolationType.NUMBER, '0')
      .setGradientMidpointWithValue('#ffe599', SpreadsheetApp.InterpolationType.NUMBER, '30')
      .setGradientMaxpointWithValue('#ea9999', SpreadsheetApp.InterpolationType.NUMBER, '80')
      .setRanges([score]).build()]);
  }

  const bad = sheet_(SHEET.bad);
  bad.clear();
  bad.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  bad.setFrozenRows(1);
  const src = `'${SHEET.biz}'`;
  const scoreCol = columnLetter_(COL['Балл']);
  const lastCol = columnLetter_(HEAD.length);
  bad.getRange('A2').setFormula(
    `=IFERROR(SORT(FILTER(${src}!A2:${lastCol}, ${src}!${scoreCol}2:${scoreCol}>=THRESHOLD), ${COL['Балл']}, FALSE), "Пока пусто")`);
  bad.hideColumns(COL['Place ID']);
  bad.setColumnWidth(COL['Название'], 220).setColumnWidth(COL['Проблемы'], 420);
  bad.getRange(2, COL['Проверено'], bad.getMaxRows() - 1, 1).setNumberFormat('dd.mm.yyyy hh:mm');

  const def = ss.getSheetByName('Лист1') || ss.getSheetByName('Sheet1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  ss.setActiveSheet(qs);
  ss.toast('Таблица готова. Дальше: «Указать API-ключ», затем впишите запросы и «Собрать бизнесы».', 'Лиды', 8);
}

function setApiKey() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('API-ключ Google',
    'Ключ из Google Cloud с включёнными Places API (New) и PageSpeed Insights API.\nХранится в свойствах скрипта, в таблице его не видно.',
    ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  PropertiesService.getScriptProperties().setProperty('GOOGLE_API_KEY', r.getResponseText().trim());
  ui.alert('Ключ сохранён.');
}

function stopChecking() {
  deleteTriggers_();
  SpreadsheetApp.getActive().toast('Фоновая проверка остановлена.', 'Лиды');
}

function requeueErrors() {
  const biz = sheet_(SHEET.biz);
  const n = biz.getLastRow() - 1;
  if (n < 1) return;
  const r = biz.getRange(2, COL['Статус'], n, 1);
  const v = r.getValues().map(([s]) => [s === ST.error ? ST.queued : s]);
  r.setValues(v);
  ensureTrigger_();
  SpreadsheetApp.getActive().toast('Строки с ошибкой снова в очереди.', 'Лиды');
}

// ---------- Сбор бизнесов ----------

function collectBusinesses() {
  const key = apiKey_();
  const s = settings_();
  const ss = SpreadsheetApp.getActive();
  const qs = sheet_(SHEET.queries);
  const biz = sheet_(SHEET.biz);

  const known = new Set(biz.getLastRow() > 1
    ? biz.getRange(2, 1, biz.getLastRow() - 1, 1).getValues().map(r => r[0]) : []);
  const queries = qs.getLastRow() > 1 ? qs.getRange(2, 1, qs.getLastRow() - 1, 2).getValues() : [];
  const started = Date.now();
  let added = 0, left = 0;

  for (let i = 0; i < queries.length; i++) {
    const q = String(queries[i][0]).trim();
    if (!q || queries[i][1]) continue; // пустой или уже собран
    if (Date.now() - started > RUN_MS) { left++; continue; }

    let places;
    try {
      places = searchPlaces_(q, key, s);
    } catch (e) {
      qs.getRange(i + 2, 2).setValue('ошибка: ' + e.message);
      continue;
    }
    const rows = [];
    for (const p of places) {
      if (known.has(p.id) || p.businessStatus === 'CLOSED_PERMANENTLY') continue;
      known.add(p.id);
      const row = placeRow_(p, q, s);
      if (row) rows.push(row);
    }
    if (rows.length) biz.getRange(biz.getLastRow() + 1, 1, rows.length, HEAD.length).setValues(rows);
    qs.getRange(i + 2, 2).setValue(`найдено ${places.length}, новых ${rows.length}`);
    SpreadsheetApp.flush();
    added += rows.length;
  }

  ensureTrigger_();
  ss.toast(`Добавлено бизнесов: ${added}.` + (left ? ` Не успели запросов: ${left} — запустите ещё раз.` : '') +
    ' Сайты проверяются в фоне.', 'Лиды', 10);
}

function searchPlaces_(q, key, s) {
  const out = [];
  let token = '';
  for (let page = 0; page < 3; page++) { // API отдаёт максимум 60 мест на запрос
    const body = { textQuery: q, pageSize: 20, languageCode: s.lang || 'ru' };
    if (s.region) body.regionCode = String(s.region).trim();
    if (token) body.pageToken = token;
    const r = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': PLACES_FIELDS }, muteHttpExceptions: true,
    });
    const j = JSON.parse(r.getContentText() || '{}');
    if (r.getResponseCode() !== 200) throw new Error('Places API: ' + ((j.error && j.error.message) || r.getResponseCode()));
    out.push(...(j.places || []));
    token = j.nextPageToken;
    if (!token) break;
    Utilities.sleep(1000);
  }
  return out;
}

function placeRow_(p, q, s) {
  const site = p.websiteUri || '';
  if (!site && !/^д/i.test(String(s.noSite))) return null;
  return [
    p.id,
    (p.displayName && p.displayName.text) || '',
    (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || '',
    p.formattedAddress || '',
    p.nationalPhoneNumber || p.internationalPhoneNumber || '',
    p.rating || '',
    p.userRatingCount || '',
    p.googleMapsUri || '',
    site,
    q,
    site ? ST.queued : ST.noSite,
    site ? '' : 100,
    site ? '' : 'Нет сайта',
    '',
    '',
  ];
}

// ---------- Проверка сайтов ----------

function checkSites() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // прошлый проход ещё идёт
  try {
    const key = apiKey_();
    const s = settings_();
    const biz = sheet_(SHEET.biz);
    const year = new Date().getFullYear();
    const started = Date.now();

    while (Date.now() - started < RUN_MS) {
      const last = biz.getLastRow();
      const data = last > 1 ? biz.getRange(2, 1, last - 1, HEAD.length).getValues() : [];
      const batch = [];
      for (let i = 0; i < data.length && batch.length < (Number(s.batch) || 5); i++) {
        if (data[i][COL['Статус'] - 1] === ST.queued) batch.push({ row: i + 2, url: String(data[i][COL['Сайт'] - 1]) });
      }
      if (!batch.length) {
        deleteTriggers_();
        SpreadsheetApp.getActive().toast('Все сайты проверены.', 'Лиды');
        return;
      }

      const psi = pageSpeed_(batch.map(b => b.url), key);
      batch.forEach((b, k) => {
        let res;
        try {
          res = evaluate_(b.url, fetchPage_(b.url), psi[k], year);
        } catch (e) {
          res = { status: ST.error, score: '', problems: 'Ошибка проверки: ' + e.message };
        }
        const perf = psi[k] && psi[k].perf != null ? psi[k].perf : '';
        biz.getRange(b.row, COL['Статус'], 1, 5).setValues([[res.status, res.score, res.problems, perf, new Date()]]);
      });
      SpreadsheetApp.flush();
    }
    ensureTrigger_(); // не успели — продолжим следующим запуском
  } finally {
    lock.releaseLock();
  }
}

/** PageSpeed Insights для пачки сайтов параллельно. */
function pageSpeed_(urls, key) {
  const reqs = urls.map(u => ({
    url: 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&category=seo' +
      '&url=' + encodeURIComponent(normalizeUrl_(u)) + '&key=' + encodeURIComponent(key),
    muteHttpExceptions: true,
  }));
  let resps;
  try {
    resps = UrlFetchApp.fetchAll(reqs);
  } catch (e) {
    return urls.map(() => ({ error: e.message }));
  }
  return resps.map(r => {
    try {
      const j = JSON.parse(r.getContentText());
      if (r.getResponseCode() !== 200) return { error: (j.error && j.error.message) || String(r.getResponseCode()) };
      const c = j.lighthouseResult.categories;
      return {
        perf: c.performance && c.performance.score != null ? Math.round(c.performance.score * 100) : null,
        seo: c.seo && c.seo.score != null ? Math.round(c.seo.score * 100) : null,
      };
    } catch (e) {
      return { error: e.message };
    }
  });
}

/** Скачивает главную, сам проходит редиректы, чтобы узнать конечный адрес. */
function fetchPage_(url) {
  let cur = normalizeUrl_(url);
  let sslError = false;
  for (let hop = 0; hop < 6; hop++) {
    let r;
    try {
      r = UrlFetchApp.fetch(cur, {
        followRedirects: false, muteHttpExceptions: true,
        validateHttpsCertificates: !sslError, headers: { 'User-Agent': UA },
      });
    } catch (e) {
      if (!sslError && /^https:/i.test(cur) && /ssl|certificate|handshake|сертификат/i.test(e.message)) {
        sslError = true;
        hop--;
        continue;
      }
      return { error: e.message, finalUrl: cur, sslError };
    }
    const code = r.getResponseCode();
    if (code >= 300 && code < 400) {
      const h = r.getHeaders();
      const loc = h.Location || h.location;
      if (!loc) return { code, finalUrl: cur, html: '', sslError };
      cur = resolveUrl_(cur, loc);
      continue;
    }
    return { code, finalUrl: cur, html: code < 400 ? r.getContentText().slice(0, 500000) : '', sslError };
  }
  return { error: 'слишком много перенаправлений', finalUrl: cur, sslError };
}

/** Балл «плохости» 0–100 и список проблем. Чистая функция — без обращений к сети. */
function evaluate_(url, page, psi, year) {
  const problems = [];
  let score = 0;
  const add = (pts, msg) => { score += pts; problems.push(msg); };
  const done = () => ({ status: ST.done, score: Math.min(score, 100), problems: problems.join('; ') || '—' });

  if (SOCIAL_HOST.test(hostOf_(url))) {
    add(70, 'Вместо сайта — соцсеть/каталог');
    return done();
  }
  if (page.error || page.code >= 400) {
    add(70, page.error ? `Сайт не открывается (${page.error})` : `Сайт отдаёт ошибку ${page.code}`);
    return done();
  }

  const html = page.html || '';
  const finalUrl = page.finalUrl || url;
  if (SOCIAL_HOST.test(hostOf_(finalUrl))) add(60, 'Сайт перенаправляет в соцсеть/каталог');
  if (FREE_HOST.test(hostOf_(finalUrl))) add(10, 'Бесплатный поддомен конструктора');
  if (!/^https:/i.test(finalUrl)) add(15, 'Нет HTTPS');
  else if (page.sslError) add(15, 'Битый SSL-сертификат');

  if (!/<meta[^>]+name\s*=\s*["']?viewport/i.test(html)) add(20, 'Не адаптирован под телефоны');

  const y = copyrightYear_(html, year);
  if (y && y <= year - 3) add(y <= year - 6 ? 15 : 10, `© ${y} — давно не обновлялся`);

  if (/<frameset|\.swf["'?]|<marquee|<blink|<bgsound/i.test(html)) add(15, 'Устаревшие технологии (Flash/фреймы/marquee)');
  if (/<table[^>]+(width\s*=\s*["']?\d{3,}|bgcolor)/i.test(html) || /<font[\s>]/i.test(html)) add(10, 'Вёрстка из 2000-х (таблицы/font)');
  const jq = html.match(/jquery[-.\/]?v?(1\.\d+)(?:\.\d+)?(?:\.min|\.pack)?\.js/i);
  if (jq) add(5, `Старый jQuery ${jq[1]}`);

  if (!/<title[^>]*>\s*[^<\s]/i.test(html)) add(5, 'Нет заголовка страницы');
  if (!/<meta(?=[^>]*name\s*=\s*["']?description)(?=[^>]*content\s*=\s*["']\s*[^"'\s])[^>]*>/i.test(html)) add(5, 'Нет meta description');

  if (psi && psi.perf != null) {
    if (psi.perf < 30) add(20, `Очень медленный на телефоне (PageSpeed ${psi.perf})`);
    else if (psi.perf < 50) add(10, `Медленный на телефоне (PageSpeed ${psi.perf})`);
  }
  if (psi && psi.seo != null && psi.seo < 70) add(5, `Слабое SEO (${psi.seo}/100)`);

  return done();
}

/** Самый поздний год в «© 2012», «© 2012–2019», «Copyright 2015». */
function copyrightYear_(html, year) {
  const re = /(?:©|&copy;|&#169;|&#xa9;|copyright)[^<\d]{0,40}((?:19|20)\d{2})(?:\s*(?:-|–|—|&ndash;|&mdash;)\s*((?:19|20)\d{2}))?/gi;
  let best = null, m;
  while ((m = re.exec(html))) {
    const y = Number(m[2] || m[1]);
    if (y <= year && (best === null || y > best)) best = y;
  }
  return best;
}

// ---------- Вспомогательное ----------

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function settings_() {
  const st = SpreadsheetApp.getActive().getSheetByName(SHEET.settings);
  if (!st) throw new Error('Сначала запустите «Подготовить таблицу».');
  const rows = st.getRange(1, 1, Math.max(st.getLastRow(), 1), 2).getValues();
  const out = {};
  for (const s of SETTINGS) {
    const r = rows.find(row => row[0] === s.label);
    out[s.k] = r && r[1] !== '' ? r[1] : s.def;
  }
  return out;
}

function apiKey_() {
  const k = PropertiesService.getScriptProperties().getProperty('GOOGLE_API_KEY');
  if (!k) throw new Error('Сначала укажите API-ключ: меню «🔎 Лиды» → «Указать API-ключ».');
  return k;
}

function ensureTrigger_() {
  if (ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'checkSites')) return;
  ScriptApp.newTrigger('checkSites').timeBased().everyMinutes(5).create();
}

function deleteTriggers_() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'checkSites')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

function normalizeUrl_(u) {
  u = String(u).trim();
  return /^https?:\/\//i.test(u) ? u : 'http://' + u;
}

function hostOf_(u) {
  const m = normalizeUrl_(u).match(/^https?:\/\/([^\/?#:]+)/i);
  return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
}

function resolveUrl_(base, loc) {
  if (/^https?:\/\//i.test(loc)) return loc;
  const origin = base.match(/^https?:\/\/[^\/?#]+/i)[0];
  if (loc.startsWith('//')) return base.split(':')[0] + ':' + loc;
  if (loc.startsWith('/')) return origin + loc;
  const path = base.slice(origin.length).replace(/[?#].*$/, '');
  return origin + (path.replace(/\/[^\/]*$/, '/') || '/') + loc;
}

function columnLetter_(n) {
  let s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

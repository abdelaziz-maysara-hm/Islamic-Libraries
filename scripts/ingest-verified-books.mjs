/* Verified book ingestion.
   Discovers candidates from the Waqfeya books API, then accepts a book only
   after its own HTTPS page returns 200 and the visible title and author match
   the page data exactly. Shamela book pages answer with a Cloudflare challenge
   from this environment, so they are audited and left unchanged rather than guessed.
   Usage:
     node scripts/ingest-verified-books.mjs
     node scripts/ingest-verified-books.mjs --check
     node scripts/ingest-verified-books.mjs --self-test
*/
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const cacheDir = join(root, 'scripts', '.cache', 'book-ingest');
const booksDir = join(root, 'assets', 'js', 'books');
const manifestPath = join(booksDir, 'manifest.js');
const searchIndexPath = join(root, 'assets', 'js', 'books-search-index.js');
const directoryPath = join(root, 'books-all.html');
const directoryStart = '<!-- BEGIN VERIFIED CATALOG DIRECTORY -->';
const directoryEnd = '<!-- END VERIFIED CATALOG DIRECTORY -->';
const reportPath = join(root, 'docs', 'book-catalog-verification-2026-12-12.md');
const TARGET_TOTAL = Number(process.env.BOOK_TARGET || 5000);
const CHUNK_SIZE = 200;
const STATIC_MAX = 213;
const USER_AGENT = 'Mozilla/5.0 (compatible; IslamicLibrariesCatalog/1.0; +https://islamiclibraries.com)';

const CATEGORY_RULES = [
  ['usul', /أصول الفقه/],
  ['siasa', /السياسة الشرعية/],
  ['adhkar', /الأذكار/],
  ['aqeedah', /التوحيد والعقيدة|الفرق والأديان/],
  ['seerah', /السيرة النبوية|التراجم والأعلام|كتب الأنساب|التاريخ الإسلامي|تاريخ المملكة|تاريخ أفريقيا/],
  ['tafsir', /كتب التفاسير|علوم القرآن|التجويد|أصول التفسير|مباحث قرآنية/],
  ['hadith', /الحديث|الجرح والتعديل|الكتب الستة|المسانيد|فهارس الحديث/],
  ['fiqh', /الفقه|الفرائض|الفتاوى|الحج والعمرة|الأحوال الشخصية/],
  ['lugha', /كتب اللغة|البلاغة|النحو والصرف|العروض/],
  ['tasawwuf', /التزكية|الأخلاق والآداب/],
];
const SKIP_CATEGORY = /المصاحف|الحاسب|الذكاء|الطب|الزراع|الفنون|كتب الأدب|الجغرافيا|كتب القانون|العلوم السياسية|الاقتصاد|الإدارة|العسكرية|الأطفال|التربية والتعليم|علم النفس|المنطق|الإعلام|الموسوعات|المؤتمرات|المكتبات وطرق البحث|الأدلة والفهارس|غير العربية|اليابانية|قريباً|قريبا|صدرت حديثا|العلوم البحتة|التكنولوجيا|الإحصاء|علم الاجتماع|الثقافة الإسلامية العامة|الدعوة والدفاع|قضايا الإصلاح/;
const BAD_AUTHORS = new Set(['كتاب سماوي', 'بدون', 'بدون مؤلف', 'مجهول', 'غير معروف', 'غير محدد', 'لا يوجد', 'غير مذكور', 'مؤلف غير معروف']);

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function todayInCairo() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function decodeHtml(value) {
  return String(value)
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ');
}

function normalizeIdentity(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function identityKey(title, author) {
  return `${normalizeIdentity(title)}\n${normalizeIdentity(author)}`;
}

function mapCategory(name) {
  const label = String(name || '');
  if (!label || SKIP_CATEGORY.test(label)) return null;
  for (const [id, pattern] of CATEGORY_RULES) {
    if (pattern.test(label)) return id;
  }
  return null;
}

function visibleText(html) {
  return decodeHtml(String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' '));
}

function unescapeEmbeddedJson(html) {
  return String(html).replace(/\\"/g, '"');
}

export function parseWaqfeyaBookPage(html, permalink) {
  const h1 = String(html).match(/<h1[^>]*>([^<]*)<\/h1>/i);
  const h1Title = h1 ? decodeHtml(h1[1]).trim() : '';
  const text = unescapeEmbeddedJson(html);
  const permalinkPattern = new RegExp(`"name":"([^"]*)","permalink":"${String(permalink).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`);
  const nameMatch = text.match(permalinkPattern);
  if (!nameMatch) return { ok: false, reason: 'page-missing-permalink' };
  const name = nameMatch[1].trim();
  const after = text.slice(nameMatch.index, nameMatch.index + 12000);
  const author = after.match(/"author":\{"_id":"[^"]+","name":"([^"]*)"/);
  const category = after.match(/"category":\{"_id":"[^"]+","name":"([^"]*)"/);
  const pages = after.match(/"pages":"(\d+)"/);
  if (!author || !category) return { ok: false, reason: 'page-missing-author-or-category' };
  const authorName = author[1].trim();
  const categoryName = category[1].trim();
  const visible = visibleText(html);
  if (!h1Title || h1Title !== name) return { ok: false, reason: 'h1-mismatch', h1Title, name };
  if (!visible.includes(name) || !visible.includes(authorName)) return { ok: false, reason: 'not-visible' };
  return {
    ok: true,
    title: name,
    author: authorName,
    categoryName,
    pages: pages ? Number(pages[1]) : null,
  };
}

function categoryOf(name) {
  return mapCategory(name);
}

function runSelfTest() {
  const permalink = 'زاد-الفقير-abc';
  const embedded = JSON.stringify({
    name: 'زاد الفقير',
    permalink,
    pages: '12',
    category: { _id: 'c', name: '217.1 كتب الفقه الحنفي' },
    author: { _id: 'a', name: 'ابن الهمام' },
  }).replaceAll('"', '\\"');
  const html = `<h1>زاد الفقير</h1><p>ابن الهمام</p><script>${embedded}</script>`;
  const parsed = parseWaqfeyaBookPage(html, permalink);
  assert(parsed.ok && parsed.title === 'زاد الفقير' && parsed.author === 'ابن الهمام', 'fixture should verify');
  assert(parsed.pages === 12, 'fixture pages');
  assert(categoryOf(parsed.categoryName) === 'fiqh', 'fiqh mapping');
  const mismatch = parseWaqfeyaBookPage(html.replace('<h1>زاد الفقير</h1>', '<h1>كتاب آخر</h1>'), permalink);
  assert(!mismatch.ok && mismatch.reason === 'h1-mismatch', 'h1 mismatch must fail');
  assert(categoryOf('216.1 كتب أصول الفقه وقواعده') === 'usul', 'usul before fiqh');
  assert(categoryOf('216.9 كتب السياسة الشرعية والأحكام السلطانية') === 'siasa', 'siasa mapping');
  assert(categoryOf('320 كتب العلوم السياسية') === null, 'modern politics is not siasa');
  assert(categoryOf('211.1 المصاحف الشريفة والتفاسير') === null, 'mushaf category is not tafsir');
  assert(categoryOf('212 كتب التفاسير') === 'tafsir', 'tafsir mapping');
  assert(categoryOf('213.4 كتب الكتب الستة') === 'hadith', 'hadith mapping');
  assert(categoryOf('810 كتب الأدب') === null, 'literature is not forced into a category');
  console.log('Verified-ingest self-test passed.');
}

function loadExistingBooks() {
  const context = vm.createContext({ window: {}, console });
  for (const file of ['books-base.js', 'books-extra.js']) {
    vm.runInContext(readFileSync(join(root, 'assets', 'js', file), 'utf8'), context, { filename: file });
  }
  const books = context.window.ALL_BOOKS || [];
  const categories = context.window.BOOKS_CATEGORIES || [];
  assert(books.length === STATIC_MAX, `expected ${STATIC_MAX} existing books, found ${books.length}`);
  return { books, categories };
}

function bookSourceUrl(book) {
  if (book.sourceStatus === 'mismatch') return null;
  if (/^\d+$/.test(String(book.shamela || ''))) return `https://shamela.ws/book/${book.shamela}`;
  if (book.externalSource) return String(book.externalSource);
  return null;
}

let nextSlot = 0;
let gapMs = 160;

async function pace() {
  const now = Date.now();
  const at = Math.max(now, nextSlot);
  nextSlot = at + gapMs;
  if (at > now) await sleep(at - now);
}

async function fetchUrl(url, { accept = 'text/html,application/json', timeout = 25000 } = {}) {
  await pace();
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeout),
    headers: {
      'user-agent': USER_AGENT,
      accept,
      'accept-language': 'ar,en;q=0.8',
    },
  });
  const text = await response.text();
  return {
    status: response.status,
    url: response.url,
    type: response.headers.get('content-type') || '',
    text,
  };
}

async function fetchWithRetry(url, options) {
  let last = null;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      last = await fetchUrl(url, options);
    } catch (error) {
      last = { status: 0, url, type: '', text: '', error: error.message };
    }
    if (last.status === 200 || last.status === 404 || last.status === 410) return last;
    if (![0, 403, 429, 500, 502, 503, 504].includes(last.status)) return last;
    await sleep(Math.min(20000, 800 * (2 ** (attempt - 1))));
  }
  return last;
}

function cacheName(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 24);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, value) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(value), 'utf8');
}

async function loadListingPages() {
  const dir = join(cacheDir, 'listings');
  mkdirSync(dir, { recursive: true });
  const books = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const cachePath = join(dir, `page-${String(page).padStart(3, '0')}.json`);
    let payload;
    if (existsSync(cachePath)) payload = readJson(cachePath);
    else {
      const url = `https://waqfeya.net/books/books-api?page=${page}&pageSize=100`;
      const response = await fetchWithRetry(url, { accept: 'application/json' });
      if (response.status !== 200) fail(`Waqfeya listing page ${page} returned HTTP ${response.status}`);
      payload = JSON.parse(response.text);
      writeJson(cachePath, payload);
    }
    const rows = Array.isArray(payload.data) ? payload.data : [];
    if (!rows.length) break;
    totalPages = Number(payload.pagination?.totalPages || page);
    books.push(...rows);
    if (page % 10 === 0 || page === totalPages) console.log(`[ingest] listing ${page}/${totalPages} (${books.length} rows)`);
    page += 1;
  }
  return books;
}

function candidateFromApi(row) {
  const title = String(row?.name || '').trim();
  const author = String(row?.author?.name || '').trim();
  const categoryName = String(row?.category?.name || '').trim();
  const permalink = String(row?.permalink || '').trim();
  const category = mapCategory(categoryName);
  if (!category || !title || !author || !permalink) return null;
  if (/[<>]/.test(title) || /[<>]/.test(author)) return null;
  if (title.length < 2 || title.length > 400 || author.length < 2 || author.length > 400) return null;
  if (BAD_AUTHORS.has(author)) return null;
  if (!/[a-f0-9]{16,}$/i.test(permalink)) return null;
  return { title, author, categoryName, category, permalink };
}

function isWaqfeyaBookUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === 'waqfeya.net' || url.hostname === 'www.waqfeya.net')
      && url.pathname.startsWith('/books/') && !url.username && !url.password && !url.port && !url.search && !url.hash;
  } catch {
    return false;
  }
}

async function verifyCandidate(candidate) {
  const cachePath = join(cacheDir, 'pages', `${cacheName(candidate.permalink)}.json`);
  if (existsSync(cachePath)) return readJson(cachePath);
  const requested = `https://waqfeya.net/books/${encodeURIComponent(candidate.permalink)}`;
  const response = await fetchWithRetry(requested);
  let result;
  if (response.status !== 200 || !/text\/html/i.test(response.type)) {
    result = { ok: false, reason: `http-${response.status}`, status: response.status };
  } else if (/challenge-platform|cf-browser-verification|Just a moment/i.test(response.text)) {
    result = { ok: false, reason: 'challenge', status: response.status };
  } else if (!isWaqfeyaBookUrl(response.url)) {
    result = { ok: false, reason: 'redirected-away', url: response.url, status: response.status };
  } else {
    const parsed = parseWaqfeyaBookPage(response.text, candidate.permalink);
    const hex = candidate.permalink.match(/[a-f0-9]{16,}$/i)?.[0].toLowerCase();
    if (!parsed.ok) result = { ok: false, reason: parsed.reason, status: 200 };
    else if (parsed.title !== candidate.title || parsed.author !== candidate.author || parsed.categoryName !== candidate.categoryName) {
      result = { ok: false, reason: 'candidate-mismatch', status: 200 };
    } else if (hex && !response.url.toLowerCase().includes(hex)) {
      result = { ok: false, reason: 'url-id-mismatch', status: 200 };
    } else if (mapCategory(parsed.categoryName) !== candidate.category) {
      result = { ok: false, reason: 'category-mismatch', status: 200 };
    } else {
      result = {
        ok: true,
        status: 200,
        title: parsed.title,
        author: parsed.author,
        category: candidate.category,
        categoryName: parsed.categoryName,
        externalSource: response.url,
        pages: Number.isInteger(parsed.pages) && parsed.pages > 0 && parsed.pages < 20000 ? parsed.pages : undefined,
      };
    }
  }
  mkdirSync(join(cachePath, '..'), { recursive: true });
  writeFileSync(cachePath, JSON.stringify(result), 'utf8');
  return result;
}

function readAccepted() {
  const path = join(cacheDir, 'accepted.jsonl');
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

function appendAccepted(book) {
  mkdirSync(cacheDir, { recursive: true });
  appendFileSync(join(cacheDir, 'accepted.jsonl'), `${JSON.stringify(book)}\n`);
}

async function auditExisting(books) {
  const cachePath = join(cacheDir, 'existing-audit.json');
  if (existsSync(cachePath)) return readJson(cachePath);
  const savedGap = gapMs;
  gapMs = 80;
  const summary = { checked: 0, http200: 0, challenged: 0, other: 0, noUrl: 0, unchanged: true, samples: [] };
  const jobs = books.map((book) => ({ id: book.id, title: book.title, url: bookSourceUrl(book), status: book.sourceStatus || '' }));
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const job = jobs[cursor];
      cursor += 1;
      summary.checked += 1;
      if (!job.url) {
        summary.noUrl += 1;
        continue;
      }
      const response = await fetchWithRetry(job.url, { timeout: 12000 });
      const challenged = response.status === 403 || /challenge-platform|Just a moment/i.test(response.text || '');
      if (challenged) summary.challenged += 1;
      else if (response.status === 200) summary.http200 += 1;
      else summary.other += 1;
      if (summary.samples.length < 12) {
        summary.samples.push({ id: job.id, status: response.status, challenged, host: (() => { try { return new URL(job.url).hostname; } catch { return ''; } })() });
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  gapMs = savedGap;
  writeJson(cachePath, summary);
  return summary;
}

function writeCatalog(accepted, categories, audit) {
  mkdirSync(booksDir, { recursive: true });
  const reviewedOn = todayInCairo();
  const books = accepted.map((book, index) => {
    const record = {
      id: STATIC_MAX + 1 + index,
      title: book.title,
      author: book.author,
      category: book.category,
      externalSource: book.externalSource,
      sourceReviewedOn: reviewedOn,
      verified: true,
    };
    if (book.pages) record.pages = book.pages;
    return record;
  });
  for (const name of readdirSync(booksDir)) {
    if (/^chunk-\d+\.js$/.test(name)) rmSync(join(booksDir, name));
  }
  const chunks = [];
  for (let offset = 0; offset < books.length; offset += CHUNK_SIZE) {
    const slice = books.slice(offset, offset + CHUNK_SIZE);
    const id = String(chunks.length + 1).padStart(3, '0');
    const file = `assets/js/books/chunk-${id}.js`;
    chunks.push({ id, file, from: slice[0].id, to: slice[slice.length - 1].id, count: slice.length });
    const body = slice.map((book) => JSON.stringify(book)).join(',\n');
    writeFileSync(join(root, file), `/* Generated by scripts/ingest-verified-books.mjs. Do not edit by hand. */\nwindow.BOOKS_CHUNKS = window.BOOKS_CHUNKS || {};\nwindow.BOOKS_CHUNKS[${JSON.stringify(id)}] = [\n${body}\n];\n`, 'utf8');
  }
  const { books: existing } = loadExistingBooks();
  const counts = Object.fromEntries(categories.map((category) => [category.id, 0]));
  for (const book of existing.concat(books)) counts[book.category] = (counts[book.category] || 0) + 1;
  const manifest = {
    generatedOn: reviewedOn,
    source: 'https://waqfeya.net',
    staticMaxId: STATIC_MAX,
    chunkSize: CHUNK_SIZE,
    total: existing.length + books.length,
    expanded: books.length,
    counts,
    chunks,
    verification: {
      accepted: books.length,
      pageChecks: 'https://waqfeya.net/books/{permalink} HTTP 200, visible title and author exact match',
      shamela: audit,
    },
  };
  writeFileSync(manifestPath, `/* Generated by scripts/ingest-verified-books.mjs. Do not edit by hand. */\nwindow.BOOKS_CATALOG_META = ${JSON.stringify(manifest, null, 2)};\n`, 'utf8');
  const labels = new Map(categories.map((category) => [category.id, category.label]));
  const entries = books.map((book) => ({
    type: `كتاب - ${labels.get(book.category) || book.category}`,
    title: `${book.title} — ${book.author}`,
    tags: [book.title, book.author, labels.get(book.category) || book.category],
    url: `book.html?book=${book.id}`,
  }));
  writeFileSync(searchIndexPath, `/* Generated by scripts/ingest-verified-books.mjs. Do not edit by hand. */\nwindow.BOOKS_SEARCH_INDEX = ${JSON.stringify(entries)};\n`, 'utf8');
  writeDirectory(books, categories);
  writeReport(manifest, audit);
  return manifest;
}

function writeDirectory(books, categories) {
  const html = readFileSync(directoryPath, 'utf8');
  const start = html.indexOf(directoryStart);
  const end = html.indexOf(directoryEnd);
  if (start < 0 || end < start) fail('books-all.html is missing the verified catalog markers');
  const byCategory = new Map(categories.map((category) => [category.id, []]));
  for (const book of books) {
    if (!byCategory.has(book.category)) byCategory.set(book.category, []);
    byCategory.get(book.category).push(book);
  }
  const sections = [];
  for (const category of categories) {
    const rows = byCategory.get(category.id) || [];
    if (!rows.length) continue;
    sections.push([
      '          <section>',
      `            <h2>${escapeHtml(category.label)} — إضافات موثّقة</h2>`,
      '            <ul>',
      ...rows.map((book) => `              <li><a href="book.html?book=${book.id}">${escapeHtml(book.title)}</a> <span>— ${escapeHtml(book.author)}</span></li>`),
      '            </ul>',
      '          </section>',
    ].join('\n'));
  }
  const body = sections.join('\n');
  const next = `${html.slice(0, start + directoryStart.length)}\n${body}\n          ${html.slice(end)}`;
  writeFileSync(directoryPath, next, 'utf8');
}

function writeReport(manifest, audit) {
  const lines = [
    '# تحقق فهرس الكتب الموسّع — 2026-12-12',
    '',
    `الإجمالي بعد الدفعة: **${manifest.total}** كتابًا (${manifest.expanded} إضافة موثّقة فوق ${manifest.staticMaxId} كتابًا بصفحات \`kitab/\`).`,
    '',
    'كل كتاب مضاف قُبل فقط بعد جلب صفحته على المكتبة الوقفية وحصولها على HTTP 200، ثم مطابقة عنوان `<h1>` وعنوان بيانات الصفحة واسم المؤلف الظاهر مع سجل الترشيح حرفيًا. لا توجد روابط مخمّنة.',
    '',
    'صفحات الشاملة أعادت تحدي Cloudflare (HTTP 403) من بيئة التشغيل، لذلك لم تُستبدل روابطها ولم تُحسب مراجعة جديدة لها. السجلات المعلقة 26 و130 بقيت بلا رابط قراءة.',
    '',
    `- صفحات القائمة المفحوصة عبر \`/books/books-api\`: حتى اكتمال الترقيم المتاح.`,
    `- كتب وقفeya المقبولة: ${manifest.expanded}.`,
    `- تدقيق الروابط الحالية: فُحص ${audit.checked} سجلًا؛ HTTP 200: ${audit.http200}؛ تحدي/403: ${audit.challenged}؛ بلا رابط: ${audit.noUrl}؛ حالات أخرى: ${audit.other}. لم يُغيَّر سجل قائم.`,
    '',
    '## الأعداد حسب القسم',
    '',
    ...Object.entries(manifest.counts).map(([id, count]) => `- ${id}: ${count}`),
    '',
    'التفاصيل الآلية في `assets/js/books/manifest.js` وملفات `assets/js/books/chunk-*.js`.',
    '',
  ];
  writeFileSync(reportPath, lines.join('\n'), 'utf8');
}

function checkCatalog() {
  runSelfTest();
  assert(existsSync(manifestPath), 'assets/js/books/manifest.js is missing');
  const context = vm.createContext({ window: {}, console });
  vm.runInContext(readFileSync(manifestPath, 'utf8'), context, { filename: 'manifest.js' });
  const meta = context.window.BOOKS_CATALOG_META;
  assert(meta && meta.staticMaxId === STATIC_MAX, 'manifest staticMaxId must stay 213');
  assert(meta.expanded >= 1, 'verified expansion is empty');
  assert(Array.isArray(meta.chunks) && meta.chunks.length > 0, 'manifest has no chunks');
  const seenIds = new Set();
  const seenUrls = new Set();
  const expanded = [];
  for (const chunk of meta.chunks) {
    assert(/^assets\/js\/books\/chunk-\d{3}\.js$/.test(chunk.file), `unexpected chunk path ${chunk.file}`);
    const filePath = join(root, chunk.file);
    assert(existsSync(filePath), `missing ${chunk.file}`);
    vm.runInContext(readFileSync(filePath, 'utf8'), context, { filename: chunk.file });
    const rows = context.window.BOOKS_CHUNKS?.[chunk.id];
    assert(Array.isArray(rows) && rows.length === chunk.count, `chunk ${chunk.id} count mismatch`);
    assert(rows[0].id === chunk.from && rows[rows.length - 1].id === chunk.to, `chunk ${chunk.id} range mismatch`);
    for (const book of rows) {
      assert(Number.isInteger(book.id) && book.id > STATIC_MAX, `expanded id out of range: ${book.id}`);
      assert(!seenIds.has(book.id), `duplicate expanded id ${book.id}`);
      seenIds.add(book.id);
      assert(!existsSync(join(root, 'kitab', `${book.id}.html`)), `expanded id ${book.id} must not replace a static page`);
      assert(typeof book.title === 'string' && book.title.trim() && !/[<>]/.test(book.title), `bad title ${book.id}`);
      assert(typeof book.author === 'string' && book.author.trim() && !/[<>]/.test(book.author), `bad author ${book.id}`);
      assert(meta.counts[book.category] > 0, `unknown category ${book.category}`);
      assert(book.verified === true, `book ${book.id} is not marked verified`);
      assert(/^\d{4}-\d{2}-\d{2}$/.test(book.sourceReviewedOn), `book ${book.id} review date`);
      assert(isWaqfeyaBookUrl(book.externalSource), `book ${book.id} source URL`);
      assert(!seenUrls.has(book.externalSource), `duplicate source ${book.externalSource}`);
      seenUrls.add(book.externalSource);
      if (book.pages != null) assert(Number.isInteger(book.pages) && book.pages > 0, `book ${book.id} pages`);
      expanded.push(book);
    }
  }
  assert(expanded.length === meta.expanded, 'expanded count does not match chunk rows');
  const { books, categories } = loadExistingBooks();
  const identities = new Set(books.map((book) => identityKey(book.title, book.author)));
  for (const book of expanded) {
    const key = identityKey(book.title, book.author);
    assert(!identities.has(key), `expanded book duplicates an existing record: ${book.title}`);
    identities.add(key);
  }
  const counts = Object.fromEntries(categories.map((category) => [category.id, 0]));
  for (const book of books.concat(expanded)) counts[book.category] += 1;
  for (const category of categories) {
    assert(meta.counts[category.id] === counts[category.id], `count mismatch for ${category.id}`);
  }
  assert(meta.total === books.length + expanded.length, 'manifest total mismatch');
  const indexSource = readFileSync(searchIndexPath, 'utf8');
  const indexJson = indexSource.match(/window\.BOOKS_SEARCH_INDEX\s*=\s*(\[[\s\S]*\]);?\s*$/)?.[1];
  assert(indexJson, 'could not parse books-search-index.js');
  const index = JSON.parse(indexJson);
  assert(index.length === expanded.length, 'search index length mismatch');
  const directory = readFileSync(directoryPath, 'utf8');
  expanded.forEach((book, position) => {
    const entry = index[position];
    assert(entry.url === `book.html?book=${book.id}`, `search index URL for ${book.id}`);
    assert(entry.tags[0] === book.title && entry.tags[1] === book.author, `search index text for ${book.id}`);
    assert(directory.includes(`href="book.html?book=${book.id}"`), `noscript directory missing ${book.id}`);
  });
  for (let id = 1; id <= STATIC_MAX; id += 1) {
    assert(existsSync(join(root, 'kitab', `${id}.html`)), `missing static kitab/${id}.html`);
  }
  const bookUrl = readFileSync(join(root, 'assets', 'js', 'book-url.js'), 'utf8');
  const bookData = readFileSync(join(root, 'assets', 'js', 'books-data.js'), 'utf8');
  const bookHtml = readFileSync(join(root, 'book.html'), 'utf8');
  assert(bookUrl.includes(`STATIC_MAX_DEFAULT = ${STATIC_MAX}`), 'book-url static max drifted');
  assert(bookData.includes(`STATIC_BOOK_MAX = ${STATIC_MAX}`), 'books-data static max drifted');
  assert(bookHtml.includes(`STATIC_BOOK_MAX = ${STATIC_MAX}`), 'book.html static max drifted');
  console.log(`Verified catalog check passed: ${meta.total} books (${meta.expanded} expanded, ${meta.chunks.length} chunks).`);
}

async function ingest() {
  runSelfTest();
  mkdirSync(cacheDir, { recursive: true });
  const { books, categories } = loadExistingBooks();
  const need = Math.max(0, TARGET_TOTAL - books.length);
  console.log(`[ingest] existing ${books.length}; target total ${TARGET_TOTAL}; need ${need}`);
  const audit = await auditExisting(books);
  console.log(`[ingest] existing-source audit: 200=${audit.http200} challenged=${audit.challenged} other=${audit.other} noUrl=${audit.noUrl}`);
  const listing = await loadListingPages();
  const seenPermalinks = new Set();
  const seenKeys = new Set(books.map((book) => identityKey(book.title, book.author)));
  for (const book of readAccepted()) seenKeys.add(identityKey(book.title, book.author));
  const buckets = new Map();
  let skipped = 0;
  for (const row of listing) {
    const candidate = candidateFromApi(row);
    if (!candidate) {
      skipped += 1;
      continue;
    }
    if (seenPermalinks.has(candidate.permalink) || seenKeys.has(identityKey(candidate.title, candidate.author))) {
      skipped += 1;
      continue;
    }
    seenPermalinks.add(candidate.permalink);
    if (!buckets.has(candidate.category)) buckets.set(candidate.category, []);
    buckets.get(candidate.category).push(candidate);
  }
  const queue = [];
  const cats = [...buckets.keys()];
  for (let round = 0; queue.length < 20000; round += 1) {
    let added = false;
    for (const category of cats) {
      const bucket = buckets.get(category);
      if (round < bucket.length) {
        queue.push(bucket[round]);
        added = true;
      }
    }
    if (!added) break;
  }
  console.log(`[ingest] candidates ${queue.length}; skipped unmapped/duplicate ${skipped}`);
  const already = readAccepted();
  const donePermalinks = new Set(already.map((book) => book.permalink));
  let acceptedCount = already.length;
  const reasons = {};
  let blocked = 0;
  let cursor = 0;
  const concurrency = Number(process.env.BOOK_CONCURRENCY || 4);
  gapMs = Number(process.env.BOOK_GAP_MS || 160);
  async function worker() {
    while (acceptedCount < need && blocked < 12) {
      const index = cursor;
      cursor += 1;
      if (index >= queue.length) return;
      const candidate = queue[index];
      if (donePermalinks.has(candidate.permalink)) continue;
      const result = await verifyCandidate(candidate);
      if (!result.ok) {
        reasons[result.reason] = (reasons[result.reason] || 0) + 1;
        if (result.reason === 'challenge' || String(result.reason).startsWith('http-403') || String(result.reason).startsWith('http-429') || result.status === 403 || result.status === 429) {
          blocked += 1;
        } else blocked = 0;
        continue;
      }
      blocked = 0;
      if (acceptedCount >= need) return;
      if (seenKeys.has(identityKey(result.title, result.author))) continue;
      seenKeys.add(identityKey(result.title, result.author));
      appendAccepted({ ...result, permalink: candidate.permalink });
      acceptedCount += 1;
      if (acceptedCount % 25 === 0) console.log(`[ingest] verified ${acceptedCount}/${need} (rejects ${JSON.stringify(reasons)})`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  const accepted = readAccepted().slice(0, need);
  if (!accepted.length) fail(`No verified books were accepted. Rejects: ${JSON.stringify(reasons)}`);
  const manifest = writeCatalog(accepted, categories, audit);
  console.log(`[ingest] wrote ${manifest.expanded} verified books; total ${manifest.total}; target ${TARGET_TOTAL}; rejects ${JSON.stringify(reasons)}; blockedStreak ${blocked}`);
  if (manifest.total < TARGET_TOTAL) {
    console.log(`[ingest] stopped short of ${TARGET_TOTAL}. Gap: ${TARGET_TOTAL - manifest.total}.`);
  }
}

const args = new Set(process.argv.slice(2));
if (args.has('--self-test')) runSelfTest();
else if (args.has('--check')) checkCatalog();
else if (args.has('--finalize')) {
  const { categories } = loadExistingBooks();
  const audit = existsSync(join(cacheDir, 'existing-audit.json')) ? readJson(join(cacheDir, 'existing-audit.json')) : { checked: 0, http200: 0, challenged: 0, other: 0, noUrl: 0 };
  const manifest = writeCatalog(readAccepted().slice(0, Math.max(0, TARGET_TOTAL - STATIC_MAX)), categories, audit);
  console.log(`[ingest] finalized ${manifest.total} books`);
} else {
  ingest().catch((error) => {
    console.error(error);
    if (existsSync(join(cacheDir, 'accepted.jsonl')) && readAccepted().length) {
      const finalized = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--finalize'], { stdio: 'inherit' });
      process.exit(finalized.status || 1);
    }
    process.exit(1);
  });
}

/**
 * Pull Arabic fatwas from the public IslamHouse API, verify each public URL,
 * and write chunked JSON the static site can lazy-load.
 *
 * IslamHouse allows republishing when the original text is preserved and the
 * source is cited: https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub
 * The API key below is the public key documented by IslamHouse.
 *
 * Usage: node scripts/ingest-islamhouse-fatwas.mjs [--dry-run]
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadJsFatwas } from './fatwa-catalog.mjs';

const root = resolve(import.meta.dirname, '..');
const dryRun = process.argv.includes('--dry-run');
const API_KEY = 'paV29H2gm56kvLP';
const API = `https://api3.islamhouse.com/v3/${API_KEY}`;
const UA = 'IslamicLibraries-fatwa-ingest/1.0 (static catalog; attribution islamhouse.com)';
const CHUNK_SIZE = 80;
const dataDir = join(root, 'assets', 'data', 'fatawa');
const mapPath = join(dataDir, 'id-map.json');

const API_CATEGORY = new Map([
  [774, 'taharah'],
  [777, 'taharah'],
  [773, 'salah'],
  [775, 'sawm'],
  [778, 'zakah'],
  [776, 'hajj'],
]);

const KEYWORDS = [
  ['taharah', ['وضوء', 'الوضوء', 'تيمم', 'نجاس', 'حيض', 'نفاس', 'استنجاء', 'استجمار', 'مسح على', 'طهارة', 'جنابة', 'المذي', 'الودي', 'الاستحاضة', 'الخفين', 'الجبيرة', 'الغسل', 'يغتسل']],
  ['salah', ['صلاة', 'الصلاه', 'ركوع', 'سجود', 'أذان', 'الأذان', 'إقامة', 'الوتر', 'الجمعة', 'جنازة', 'تكبيرة', 'التشهد', 'القنوت', 'التراويح', 'قيام الليل', 'الخسوف', 'الاستسقاء', 'القبلة', 'الإمامة', 'كفن', 'دفن', 'الميت', 'جثة', 'جثث', 'مصافحة']],
  ['sawm', ['صيام', 'الصوم', 'رمضان', 'إفطار', 'سحور', 'اعتكاف', 'مفطر', 'أيام البيض', 'عاشوراء', 'ست من شوال', 'صوم']],
  ['zakah', ['زكاة', 'زكاه', 'نصاب', 'زكاة الفطر', 'صدقة الفطر', 'عروض التجارة']],
  ['hajj', ['الحج', 'حج ', 'عمرة', 'العمره', 'طواف', 'إحرام', 'عرفة', 'مزدلفة', 'الجمرات', 'الميقات', 'الهدي', 'التمتع', 'القارن', 'فدية']],
  ['usra', ['زواج', 'نكاح', 'ينكح', 'طلاق', 'طلق', 'خلع', 'مهر', 'صداق', 'دوطة', 'رضاع', 'النسب', 'عدة', 'عدت', 'إحداد', 'حداد', 'زوج', 'امرأة', 'الخطبة', 'خاطب', 'خطوب', 'النفقة', 'الحضانة', 'الظهار', 'الإيلاء', 'اللعان', 'تعدد', 'خالة', 'خالت', 'عمة', 'قطيعة الرحم', 'الرحم', 'أرحام', 'محرم', 'محارم', 'زنا', 'زان', 'اللواط', 'الاستمناء', 'النسل', 'ابنة', 'ابنتي', 'أولاد', 'أبناء', 'أخت', 'ديوث', 'وصي', 'أولياء']],
  ['muamalat', ['بيع', 'شراء', 'ربا', 'ربو', 'قرض', 'إجارة', 'شركة', 'تجارة', 'رهن', 'شفعة', 'الوقف', 'الهبة', 'لقطة', 'ميراث', 'ورثة', 'فرائض', 'وصية', 'أسهم', 'عملة', 'بنك', 'محام', 'القضاء', 'قانون', 'القوانين', 'كفالة', 'كفيل', 'احتكر', 'راتب', 'رشوة', 'وساطة', 'يتيم', 'الذهب', 'ذهب', 'دم', 'يانصيب', 'تأليف', 'تمور', 'نخيل', 'لحوم', 'مال ']],
  ['aqeedah', ['شرك', 'توحيد', 'عقيدة', 'الإيمان بالله', 'القدر', 'التوسل', 'بدعة', 'كفر', 'أسماء الله', 'الصفات', 'قبر', 'قبور', 'السحر', 'الكهانة', 'كاهن', 'منجم', 'التمائم', 'الاستغاثة', 'الذبح لغير', 'عذاب القبر', 'أشراط الساعة', 'الشيطان', 'مس من', 'الجن', 'الولاء والبراء', 'حديث ضعيف', 'الحديث الضعيف', 'أثر ضعيف', 'تطير', 'تشاؤم', 'العين', 'الحلف', 'علي الحرام', 'بحق محمد', 'لعن دين', 'وجودية', 'ماسون', 'أعمال أهله', 'الشهادتين', 'بهائ', 'شيوع', 'قادياني', 'غريب', 'الثبات على الدين']],
  ['quran', ['القرآن', 'قران', 'تلاوة', 'تفسير', 'مصحف', 'تجويد', 'القراءات', 'البسملة', 'آية', 'آيه', 'قوله تعالى', 'الورد', 'آية الكرسي']],
  ['asriya', ['إنترنت', 'الانترنت', 'تلفزيون', 'تلفاز', 'تصوير', 'جوال', 'هاتف', 'تأمين', 'عملات رقم', 'بطاقة ائتمان', 'كورونا', 'مقطع', 'مقاطع', 'الشريعة', 'حكام', 'مختلط', 'اختلاط']],
  ['adab', ['غيبة', 'نميمة', 'آداب', 'بر الوالدين', 'الوالدين', 'والد', 'كذب', 'حسد', 'لحية', 'شيب', 'إسبال', 'حرير', 'نمص', 'وشم', 'الجار', 'موسيقى', 'أغان', 'غناء', 'لهو', 'دخان', 'تدخين', 'لسان', 'النوم', 'استقامة', 'رؤيا', 'الرؤى', 'منام', 'بنطلون', 'لباس', 'لبس المرأة', 'محبة', 'مجالسة', 'ضاقت', 'أخلاق', 'زغاريد', 'عورة', 'علاج', 'ملاكمة', 'مصارعة', 'صبر', 'عناد', 'منكر', 'ثياب', 'إضراب', 'بهيمة', 'خاتم', 'دف', 'طبل', 'غش', 'زينة', 'أسواق', 'مظالم', 'غضب', 'أطفال', 'القتل', 'التعذيب', 'الصالح', 'واقع المسلمين', 'موفق']],
  ['ibadat', ['ذكر', 'دعاء', 'استغفار', 'نذر', 'يمين', 'أضحية', 'أضحى', 'ذبيحة', 'عقيقة', 'صدقة', 'رقية', 'عبادة', 'الأشهر الحرم', 'رجب', 'كفارة', 'مذهب', 'رخص الفقهاء', 'مولد', 'مسجد', 'مساجد', 'جمعا', 'اجتهاد', 'العلم النافع']],
];

function assertHtmlToText() {
  const sample = '<p>س: <strong>ما حكم الوضوء؟</strong></p><p>ج: يجوز&nbsp;الوضوء.</p>';
  const text = htmlToText(sample);
  if (!text.includes('ما حكم الوضوء؟') || !text.includes('يجوز الوضوء')) {
    throw new Error(`htmlToText fixture failed: ${JSON.stringify(text)}`);
  }
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => safeCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => safeCodePoint(parseInt(n, 16)));
}

function safeCodePoint(value) {
  if (!Number.isFinite(value) || value < 0 || value > 0x10ffff) return '';
  try { return String.fromCodePoint(value); } catch { return ''; }
}

export function htmlToText(html) {
  let text = decodeEntities(String(html || ''));
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  text = text.replace(/<script[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<\/(p|div|h\d|li|tr|blockquote|section)>/gi, '\n');
  text = text.replace(/<li[^>]*>/gi, '\n');
  text = text.replace(/<[^>]+>/g, '');
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  text = text.replace(/\r/g, '');
  text = text.replace(/[ \t]+\n/g, '\n');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.replace(/[ \t]{2,}/g, ' ');
  return text.trim();
}

function normalizeArabic(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasArabic(value) {
  return /[\u0600-\u06FF]/.test(value);
}

function keywordForms(phrase) {
  const needle = normalizeArabic(phrase);
  if (!needle) return [];
  const forms = [needle];
  // للوالدين is written without the alef of الوالدين.
  if (needle.startsWith('ال') && needle.length > 3) forms.push(needle.slice(1));
  return forms;
}

function scoreKeywords(title, answer) {
  const titleHaystack = normalizeArabic(title);
  const bodyHaystack = normalizeArabic(String(answer || '').slice(0, 700));
  let best = { category: null, score: 0 };
  for (const [category, phrases] of KEYWORDS) {
    let score = 0;
    for (const phrase of phrases) {
      const forms = keywordForms(phrase);
      if (!forms.length) continue;
      const inTitle = forms.some((form) => titleHaystack.includes(form));
      const inBody = forms[0].length >= 6 && forms.some((form) => bodyHaystack.includes(form));
      if (inTitle) score += forms[0].length * 4;
      else if (inBody) score += forms[0].length;
    }
    if (score > best.score) best = { category, score };
  }
  return best;
}

function classify(title, answer, apiCategories) {
  const specific = [...new Set(apiCategories.filter((id) => API_CATEGORY.has(id)).map((id) => API_CATEGORY.get(id)))];
  if (specific.length === 1) return { category: specific[0], method: 'islamhouse-category' };
  const scored = scoreKeywords(title, answer);
  if (specific.length > 1) {
    if (scored.category && specific.includes(scored.category)) {
      return { category: scored.category, method: 'islamhouse-category' };
    }
    return { category: specific[0], method: 'islamhouse-category' };
  }
  if (scored.score > 0 && scored.category) return { category: scored.category, method: 'keyword' };
  return { category: null, method: 'unclassified' };
}

async function getJson(url, attempt = 1) {
  const response = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(45000),
  });
  if ((response.status === 429 || response.status >= 500) && attempt < 4) {
    await delay(400 * attempt);
    return getJson(url, attempt + 1);
  }
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

function delay(ms) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms));
}

async function mapPool(items, limit, worker) {
  const output = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      output[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return output;
}

async function fetchTypedFatwas() {
  const perPage = 50;
  let page = 1;
  let pages = 1;
  const items = [];
  while (page <= pages) {
    const payload = await getJson(`${API}/main/fatwa/ar/ar/${page}/${perPage}/json`);
    pages = Number(payload.links?.pages_number || 1);
    items.push(...(payload.data || []));
    page += 1;
    await delay(120);
  }
  return items;
}

async function fetchCategoryMembers() {
  const membership = new Map();
  for (const categoryId of API_CATEGORY.keys()) {
    const perPage = 50;
    let page = 1;
    let pages = 1;
    while (page <= pages) {
      const payload = await getJson(`${API}/main/get-category-items/${categoryId}/fatwa/ar/ar/${page}/${perPage}/json`);
      pages = Number(payload.links?.pages_number || 1);
      for (const item of payload.data || []) {
        const id = String(item.id);
        if (!membership.has(id)) membership.set(id, []);
        membership.get(id).push(categoryId);
      }
      page += 1;
      await delay(80);
    }
  }
  return membership;
}

async function verifyPublicPage(sourceId, title) {
  const url = `https://islamhouse.com/ar/fatwa/${sourceId}`;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'User-Agent': UA, Accept: 'text/html' },
        signal: AbortSignal.timeout(30000),
      });
      if ((response.status === 429 || response.status >= 500) && attempt < 3) {
        await delay(500 * attempt);
        continue;
      }
      if (!response.ok) return { ok: false, reason: `http-${response.status}`, url };
      const finalUrl = response.url || url;
      if (!finalUrl.includes(`/fatwa/${sourceId}`)) return { ok: false, reason: 'redirected', url };
      const html = await response.text();
      const compact = html.replace(/\s+/g, ' ');
      const needle = title.replace(/\s+/g, ' ').trim();
      if (!compact.includes(needle)) return { ok: false, reason: 'title-missing', url };
      return { ok: true, url };
    } catch (error) {
      if (attempt === 3) return { ok: false, reason: error.name || 'network', url };
      await delay(500 * attempt);
    }
  }
  return { ok: false, reason: 'unknown', url: `https://islamhouse.com/ar/fatwa/${sourceId}` };
}

function authorsOf(item) {
  const people = Array.isArray(item.prepared_by) ? item.prepared_by : [];
  const authors = people.filter((person) => person.kind === 'author' || person.type === 'author');
  const names = (authors.length ? authors : people)
    .map((person) => String(person.title || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return [...new Set(names)];
}

function readIdMap() {
  if (!existsSync(mapPath)) return {};
  const parsed = JSON.parse(readFileSync(mapPath, 'utf8'));
  if (!parsed || typeof parsed !== 'object') return {};
  const map = {};
  for (const [key, value] of Object.entries(parsed)) {
    const id = Number(value);
    if (Number.isInteger(id) && id > 0) map[String(key)] = id;
  }
  return map;
}

function categoryLabel(categories, id) {
  return categories.find((category) => category.id === id)?.label || id;
}

async function main() {
  assertHtmlToText();
  const { fatwas: existing, categoryList } = loadJsFatwas(root);
  const existingIds = new Set(existing.map((fatwa) => String(fatwa.id)));
  const existingQuestions = new Set(existing.map((fatwa) => normalizeArabic(fatwa.q)));
  console.log(`Existing catalog: ${existing.length} fatwas.`);

  console.log('Fetching IslamHouse Arabic fatwa list...');
  const [remote, membership] = await Promise.all([fetchTypedFatwas(), fetchCategoryMembers()]);
  console.log(`API returned ${remote.length} fatwa records; ${membership.size} have a fiqh category.`);

  const skipped = [];
  const candidates = [];
  const seenQuestions = new Set();
  const seenSource = new Set();

  for (const item of remote) {
    const sourceId = String(item.id || '');
    const title = htmlToText(item.title || '');
    const answer = htmlToText(item.full_description || item.description || '');
    if (item.type && item.type !== 'fatwa') {
      skipped.push({ sourceId, reason: 'not-fatwa' });
      continue;
    }
    if (!sourceId || !title || !answer) {
      skipped.push({ sourceId, reason: 'empty' });
      continue;
    }
    if (!hasArabic(title) || !hasArabic(answer) || answer.length < 40) {
      skipped.push({ sourceId, reason: 'not-arabic-or-short', title });
      continue;
    }
    if (title.includes('\uFFFD') || answer.includes('\uFFFD')) {
      skipped.push({ sourceId, reason: 'broken-encoding', title });
      continue;
    }
    const questionKey = normalizeArabic(title);
    if (existingQuestions.has(questionKey) || seenQuestions.has(questionKey)) {
      skipped.push({ sourceId, reason: 'duplicate-question', title });
      continue;
    }
    if (seenSource.has(sourceId)) {
      skipped.push({ sourceId, reason: 'duplicate-source', title });
      continue;
    }
    seenQuestions.add(questionKey);
    seenSource.add(sourceId);
    const authors = authorsOf(item);
    const classification = classify(title, answer, membership.get(sourceId) || []);
    if (!classification.category) {
      skipped.push({ sourceId, reason: 'unclassified', title });
      continue;
    }
    candidates.push({ sourceId, title, answer, authors, classification });
  }

  console.log(`Candidates before URL verification: ${candidates.length}; skipped ${skipped.length}.`);
  const byReason = {};
  for (const row of skipped) byReason[row.reason] = (byReason[row.reason] || 0) + 1;
  console.log('Skip reasons:', byReason);

  let verified = candidates;
  if (!dryRun) {
    console.log(`Verifying ${candidates.length} public fatwa URLs...`);
    let done = 0;
    const results = await mapPool(candidates, 4, async (candidate) => {
      const check = await verifyPublicPage(candidate.sourceId, candidate.title);
      done += 1;
      if (done % 25 === 0 || done === candidates.length) console.log(`Verified ${done}/${candidates.length}`);
      return { candidate, check };
    });
    verified = [];
    for (const result of results) {
      if (result.check.ok) verified.push({ ...result.candidate, sourceUrl: result.check.url });
      else skipped.push({ sourceId: result.candidate.sourceId, reason: `verify-${result.check.reason}`, title: result.candidate.title });
    }
    console.log(`Verified ${verified.length}; failed ${candidates.length - verified.length}.`);
  } else {
    verified = verified.map((candidate) => ({
      ...candidate,
      sourceUrl: `https://islamhouse.com/ar/fatwa/${candidate.sourceId}`,
    }));
  }

  const idMap = readIdMap();
  let nextId = existing.reduce((max, fatwa) => Math.max(max, Number(fatwa.id) || 0), 0);
  for (const value of Object.values(idMap)) nextId = Math.max(nextId, Number(value) || 0);

  const records = verified
    .sort((a, b) => Number(a.sourceId) - Number(b.sourceId))
    .map((candidate) => {
      if (!idMap[candidate.sourceId]) {
        nextId += 1;
        while (existingIds.has(String(nextId)) || Object.values(idMap).includes(nextId)) nextId += 1;
        idMap[candidate.sourceId] = nextId;
      }
      const siteId = idMap[candidate.sourceId];
      const sourceNames = candidate.authors.length ? candidate.authors.join('، ') : 'إسلام هاوس';
      const label = categoryLabel(categoryList, candidate.classification.category);
      return {
        id: siteId,
        cat: candidate.classification.category,
        category: candidate.classification.category,
        q: candidate.title,
        a: candidate.answer,
        source: `${sourceNames} — إسلام هاوس (IslamHouse)`,
        sourceUrl: candidate.sourceUrl.split('?')[0],
        tags: [
          ...candidate.authors,
          'إسلام هاوس',
          `islamhouse:${candidate.sourceId}`,
          label,
          candidate.classification.method,
        ],
      };
    });

  const distribution = {};
  const methods = {};
  for (const record of records) {
    distribution[record.category] = (distribution[record.category] || 0) + 1;
    const method = record.tags[record.tags.length - 1];
    methods[method] = (methods[method] || 0) + 1;
  }
  console.log('Category distribution:', distribution);
  console.log('Classification methods:', methods);
  const unclassified = skipped.filter((row) => row.reason === 'unclassified');
  if (unclassified.length) {
    console.log(`Unclassified titles (${unclassified.length}):`);
    unclassified.forEach((row) => console.log(`- ${row.title}`));
  }

  if (dryRun) {
    console.log(`Dry run only. Would write ${records.length} fatwas. Nothing was saved.`);
    return;
  }

  mkdirSync(dataDir, { recursive: true });
  const chunks = [];
  for (let index = 0; index < records.length; index += CHUNK_SIZE) {
    const slice = records.slice(index, index + CHUNK_SIZE);
    const name = `chunk-${String(chunks.length + 1).padStart(3, '0')}.json`;
    writeFileSync(join(dataDir, name), `${JSON.stringify(slice)}\n`, 'utf8');
    chunks.push(name);
  }
  writeFileSync(mapPath, `${JSON.stringify(idMap, null, 2)}\n`, 'utf8');
  const manifest = {
    version: 1,
    source: 'https://islamhouse.com',
    api: 'https://api3.islamhouse.com/v3',
    language: 'ar',
    licenseNote: 'IslamHouse republishing policy: original text preserved, source and author cited.',
    generatedOn: new Date().toISOString().slice(0, 10),
    count: records.length,
    chunks,
  };
  writeFileSync(join(dataDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  let bytes = 0;
  for (const name of chunks) bytes += statSync(join(dataDir, name)).size;
  const report = {
    existing: existing.length,
    added: records.length,
    total: existing.length + records.length,
    skipped,
    distribution,
    methods,
    bytes,
    chunks: chunks.map((name) => ({ name, bytes: statSync(join(dataDir, name)).size })),
  };
  writeFileSync(join(dataDir, 'ingest-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${records.length} fatwas in ${chunks.length} chunks (${bytes} bytes).`);
  console.log(`Catalog total would be ${existing.length + records.length}.`);
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename);
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

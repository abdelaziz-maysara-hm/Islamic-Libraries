import { CATEGORY_BY_ID } from './meta.mjs';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORBIDDEN_GRADE = /الترمذي|ابن ماجه|أبو داود|أبي داود|النسائي|مسند أحمد|الدارقطني|الحاكم|ضعيف|موضوع|منكر|مرسل|حسن/;
const SAHIH_GRADE = /متفق عليه|صحيح البخاري|صحيح مسلم|رواه البخاري|رواه مسلم/;
const BOILERPLATE = /ويظهر أثر هذا المعنى|ويُقيد الجواب|ويقيدي الجواب|والوقف عند هذا البيان|وبهذا القدر ينضبط|هذا التحرير مقصور|يُراجع هذا التطبيق|ومن حفظ هذا القيد|الشرح مرتبط بعنوان|حتى لا يختلط الحكم|سلم من أن يزيد على النص|في الوجه [123]/;
const BOILERPLATE_CUT = /[،.]?\s*(?:ويظهر أثر هذا المعنى|ويُقيد الجواب|ويقيدي الجواب|والوقف عند هذا البيان|وبهذا القدر ينضبط|هذا التحرير مقصور|يُراجع هذا التطبيق|ومن حفظ هذا القيد|الشرح مرتبط بعنوان|حتى لا يختلط الحكم|سلم من أن يزيد على النص)[\s\S]*$/;

export function stripBoilerplate(value) {
  return String(value || '').replace(BOILERPLATE_CUT, '').replace(/\s+/g, ' ').trim();
}

export function bareArabic(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wordCount(value) {
  const text = bareArabic(value);
  return text ? text.split(' ').filter(Boolean).length : 0;
}

function fail(slug, message) {
  throw new Error(`${slug || '(no slug)'}: ${message}`);
}

export function ayahText(quran, surah, ayah) {
  const record = quran.surahs[surah - 1];
  if (!record || record.n !== surah) fail('', `missing surah ${surah}`);
  const text = record.ayahs[ayah - 1];
  if (!text) fail('', `missing ayah ${surah}:${ayah}`);
  return text;
}

export function proseBlocks(lesson) {
  return [
    lesson.lead,
    lesson.context,
    ...(lesson.points || []),
    lesson.practice,
    ...((lesson.faqs || []).map((faq) => faq.a)),
  ].filter((part) => typeof part === 'string' && part.trim());
}

export function validateLesson(lesson, quran, seen) {
  const slug = String(lesson.slug || '').trim();
  if (!SLUG_RE.test(slug) || slug.length < 8 || slug.length > 80) fail(slug, 'slug must be 8–80 lowercase ascii characters');
  if (seen.slugs.has(slug)) fail(slug, 'duplicate slug');
  seen.slugs.add(slug);

  if (!CATEGORY_BY_ID.has(lesson.category)) fail(slug, `unknown category ${lesson.category}`);
  const title = String(lesson.title || '').trim();
  if (title.length < 12 || title.length > 140) fail(slug, `title length ${title.length} is out of range`);
  if (seen.titles.has(title)) fail(slug, 'duplicate title');
  seen.titles.add(title);
  if (/[<>]/.test(title)) fail(slug, 'title contains HTML');

  const description = String(lesson.description || '').replace(/\s+/g, ' ').trim();
  if (description.length < 60 || description.length > 320) fail(slug, `description length ${description.length} is out of range`);
  lesson.description = description;

  const lead = String(lesson.lead || '').trim();
  if (wordCount(lead) < 35) fail(slug, 'lead is shorter than 35 words');
  const leadKey = bareArabic(lead).slice(0, 120);
  if (seen.leadHeads.has(leadKey)) fail(slug, 'lead opens like another article');
  seen.leadHeads.add(leadKey);

  if (!Array.isArray(lesson.points) || lesson.points.length < 3) fail(slug, 'needs at least 3 explanation points');
  for (const point of lesson.points) {
    if (wordCount(point) < 16) fail(slug, 'an explanation point is shorter than 16 words');
  }
  if (wordCount(lesson.practice) < 20) fail(slug, 'practice section is shorter than 20 words');
  if (!Array.isArray(lesson.faqs) || lesson.faqs.length < 2) fail(slug, 'needs at least 2 FAQs');
  for (const faq of lesson.faqs) {
    if (!faq.q || !faq.a || wordCount(faq.q) < 4 || wordCount(faq.a) < 12) fail(slug, 'FAQ question or answer is too short');
  }
  if (!Array.isArray(lesson.sources) || lesson.sources.length < 2) fail(slug, 'needs at least 2 named sources');
  for (const source of lesson.sources) {
    if (String(source).trim().length < 6) fail(slug, 'source name is too short');
  }

  const quotes = Array.isArray(lesson.quotes) ? lesson.quotes : [];
  for (const pair of quotes) {
    if (!Array.isArray(pair) || pair.length !== 2) fail(slug, 'quote must be [surah, ayah]');
    const [surah, ayah] = pair;
    if (!Number.isInteger(surah) || !Number.isInteger(ayah)) fail(slug, 'quote coordinates must be integers');
    ayahText(quran, surah, ayah);
  }

  if (lesson.hadith) {
    const grade = String(lesson.hadith.grade || '');
    const matn = String(lesson.hadith.matn || '');
    if (wordCount(matn) < 6) fail(slug, 'hadith matn is too short');
    if (!SAHIH_GRADE.test(grade)) fail(slug, 'hadith grade must name Bukhari, Muslim, or متفق عليه');
    if (FORBIDDEN_GRADE.test(grade)) fail(slug, 'hadith grade cites a non-sahihayn source or a weak grade');
    if (/ضعيف|موضوع|منكر/.test(matn)) fail(slug, 'hadith matn is marked weak or fabricated');
  }

  if (lesson.category === 'hadith' && !lesson.hadith) fail(slug, 'hadith articles require a sahih matn');
  if (lesson.category === 'quran' && quotes.length < 1) fail(slug, 'quran articles require a verse quote');
  if (!lesson.hadith && quotes.length < 1) fail(slug, 'article needs a Quran quote or a sahih hadith');

  if (lesson.mustInclude) {
    const haystack = bareArabic(quotes.map(([surah, ayah]) => ayahText(quran, surah, ayah)).join(' '));
    if (!haystack.includes(bareArabic(lesson.mustInclude))) {
      fail(slug, `quoted verses do not contain ${lesson.mustInclude}`);
    }
  }

  const blocks = proseBlocks(lesson);
  const proseWords = blocks.reduce((sum, block) => sum + wordCount(block), 0);
  if (proseWords < 140) fail(slug, `prose is only ${proseWords} words`);
  for (const block of blocks) {
    const key = bareArabic(block);
    if (key.length < 40) continue;
    if (seen.blocks.has(key)) fail(slug, 'repeats a prose block from another article');
    seen.blocks.add(key);
  }

  if (/TODO|placeholder|Lorem|هذا نص تجريبي|محتوى مولّد/.test(`${title}\n${lead}`)) {
    fail(slug, 'contains placeholder text');
  }
  if (BOILERPLATE.test(blocks.join('\n'))) fail(slug, 'contains repeated boilerplate');
  return proseWords;
}

export function newSeen() {
  return { slugs: new Set(), titles: new Set(), leadHeads: new Set(), blocks: new Set() };
}

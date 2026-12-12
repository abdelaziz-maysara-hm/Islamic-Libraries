import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { CATEGORIES, LEGACY_CATEGORY_OVERRIDE, LEGACY_SECTION_CATEGORY, SURAH_NAMES } from './articles/meta.mjs';
import { bareArabic, newSeen, validateLesson } from './articles/quality.mjs';
import { catalogParagraph, renderArticle, renderTopicPage } from './articles/render.mjs';

const root = resolve(import.meta.dirname, '..');
const articlesDir = join(root, 'articles');
const topicsDir = join(articlesDir, 'topics');
const indexDir = join(root, 'assets', 'js', 'articles-index');
const bankDir = join(root, 'scripts', 'articles', 'banks');
const articlesPage = join(root, 'articles.html');
const searchEntriesPath = join(root, 'data', 'articles', 'search-entries.json');
const catalogPath = join(root, 'assets', 'js', 'search-catalog.js');
const startMarker = '<!-- BEGIN GENERATED ARTICLE CATALOG -->';
const endMarker = '<!-- END GENERATED ARTICLE CATALOG -->';
const CHUNK_SIZE = 80;

function loadQuran() {
  return JSON.parse(readFileSync(join(root, 'data', 'quran', 'uthmani.json'), 'utf8'));
}

function loadLegacy() {
  const html = readFileSync(articlesPage, 'utf8');
  const pattern = /<h2 id="(articles-[^"]+)"[^>]*>[^<]*<\/h2>|<a href="articles\/([a-z0-9-]+)\.html" class="cat-card">\s*<div class="cat-icon">[^<]*<\/div>\s*<h3>([^<]+)<\/h3>\s*<p>([^<]*)<\/p>\s*<span class="count">([^<]*)<\/span>/g;
  let category = null;
  const cards = [];
  for (const match of html.matchAll(pattern)) {
    if (match[1]) {
      category = LEGACY_SECTION_CATEGORY[match[1]];
      if (!category) throw new Error(`Unknown featured section ${match[1]}`);
      continue;
    }
    const slug = match[2];
    cards.push({
      slug,
      title: match[3].trim(),
      description: match[4].trim().replace(/\s+/g, ' '),
      category: LEGACY_CATEGORY_OVERRIDE[slug] || category,
      tags: [match[5].trim()],
      legacy: true,
    });
  }
  if (cards.length !== 34) throw new Error(`Expected 34 featured articles, found ${cards.length}`);
  const context = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(join(root, 'assets', 'js', 'search-data.js'), 'utf8'), context);
  const tags = new Map((context.window.SITE_INDEX || [])
    .filter((entry) => String(entry.url || '').startsWith('articles/'))
    .map((entry) => [entry.url.slice('articles/'.length).replace(/\.html$/, ''), entry.tags || []]));
  for (const card of cards) {
    if (tags.has(card.slug) && tags.get(card.slug).length) card.tags = tags.get(card.slug);
  }
  return cards;
}

function bookTitles() {
  const context = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(join(root, 'assets', 'js', 'books-base.js'), 'utf8'), context);
  vm.runInContext(readFileSync(join(root, 'assets', 'js', 'books-extra.js'), 'utf8'), context);
  return new Set((context.window.ALL_BOOKS || []).map((book) => bareArabic(book.title)));
}

async function loadLessons() {
  if (!existsSync(bankDir)) return [];
  const files = readdirSync(bankDir).filter((name) => name.endsWith('.mjs')).sort();
  const lessons = [];
  for (const file of files) {
    const imported = await import(pathToFileURL(join(bankDir, file)).href);
    if (!Array.isArray(imported.lessons)) throw new Error(`${file} must export a lessons array`);
    lessons.push(...imported.lessons);
  }
  return lessons;
}

function indexRecord(article) {
  return [article.slug, article.title, article.description, article.category, article.tags || []];
}

function buildCatalog(counts, total, legacyCount) {
  return catalogParagraph(total, legacyCount, counts);
}

function replaceMarker(source, replacement) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  if (start < 0 || end < start || source.indexOf(startMarker, start + 1) !== -1 || source.lastIndexOf(endMarker) !== end) {
    throw new Error('articles.html is missing the article catalog markers');
  }
  return `${source.slice(0, start + startMarker.length)}\n${replacement}\n${source.slice(end)}`;
}

function writeExact(directory, files) {
  mkdirSync(directory, { recursive: true });
  const expected = new Set(files.keys());
  for (const name of readdirSync(directory)) {
    if (!expected.has(name)) rmSync(join(directory, name));
  }
  for (const [name, source] of files) writeFileSync(join(directory, name), source, 'utf8');
}

function readMap(directory, extension) {
  if (!existsSync(directory)) return new Map();
  return new Map(readdirSync(directory)
    .filter((name) => name.endsWith(extension))
    .map((name) => [name, readFileSync(join(directory, name), 'utf8')]));
}

function mapsEqual(actual, expected) {
  if (actual.size !== expected.size) return false;
  for (const [name, source] of expected) {
    if (actual.get(name) !== source) return false;
  }
  return true;
}

const quran = loadQuran();
const legacy = loadLegacy();
const lessons = await loadLessons();
const reservedTitles = bookTitles();
const seen = newSeen();
for (const article of legacy) {
  seen.slugs.add(article.slug);
  seen.titles.add(article.title);
}

let minWords = Infinity;
for (const lesson of lessons) {
  if (reservedTitles.has(bareArabic(lesson.title))) {
    throw new Error(`${lesson.slug}: title matches a book title`);
  }
  minWords = Math.min(minWords, validateLesson(lesson, quran, seen));
  if (!lesson.tags || !lesson.tags.length) lesson.tags = [lesson.category];
  if (!lesson.eyebrow) lesson.eyebrow = CATEGORIES.find((category) => category.id === lesson.category).eyebrow;
}

const byCategory = new Map(CATEGORIES.map((category) => [category.id, []]));
for (const article of [...legacy, ...lessons]) byCategory.get(article.category).push(article);
for (const list of byCategory.values()) {
  list.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
}

const generatedByCategory = new Map(CATEGORIES.map((category) => [category.id, []]));
for (const lesson of lessons) generatedByCategory.get(lesson.category).push(lesson);
for (const list of generatedByCategory.values()) list.sort((a, b) => a.title.localeCompare(b.title, 'ar'));

const surahName = (number) => SURAH_NAMES[number];
const articleFiles = new Map();
for (const [category, list] of generatedByCategory) {
  list.forEach((lesson, index) => {
    const html = renderArticle(lesson, quran, {
      surahName,
      prev: list[index - 1],
      next: list[index + 1],
    });
    articleFiles.set(`${lesson.slug}.html`, html);
  });
}

const topicFiles = new Map();
const counts = CATEGORIES
  .map((category) => ({
    id: category.id,
    label: category.label,
    count: byCategory.get(category.id).length,
  }))
  .filter((category) => category.count > 0);
for (const category of CATEGORIES) {
  const articles = byCategory.get(category.id);
  if (!articles.length) continue;
  topicFiles.set(`${category.id}.html`, renderTopicPage(category, articles));
}

const ordered = CATEGORIES.flatMap((category) => byCategory.get(category.id));
const chunks = new Map();
const chunkNames = [];
for (let offset = 0, index = 1; offset < ordered.length; offset += CHUNK_SIZE, index += 1) {
  const name = `chunk-${String(index).padStart(2, '0')}.js`;
  chunkNames.push(`assets/js/articles-index/${name}`);
  const id = name.replace(/\.js$/, '');
  const body = `window.ARTICLE_INDEX_PARTS = window.ARTICLE_INDEX_PARTS || {};\nwindow.ARTICLE_INDEX_PARTS[${JSON.stringify(id)}] = ${JSON.stringify(ordered.slice(offset, offset + CHUNK_SIZE).map(indexRecord))};\n`;
  chunks.set(name, body);
}
const manifest = `window.ARTICLE_INDEX_MANIFEST = ${JSON.stringify({
  pageSize: 12,
  total: ordered.length,
  categories: counts,
  chunks: chunkNames,
}, null, 2)};\n`;
chunks.set('manifest.js', manifest);

const searchEntries = lessons
  .map((lesson) => ({
    type: `مقال - ${CATEGORIES.find((category) => category.id === lesson.category).label}`,
    title: lesson.title,
    tags: lesson.tags,
    url: `articles/${lesson.slug}.html`,
  }))
  .sort((a, b) => a.url.localeCompare(b.url, 'en'));
const searchJson = `${JSON.stringify(searchEntries)}\n`;

const catalogHtml = buildCatalog(counts, ordered.length, legacy.length);
const expectedArticlesPage = replaceMarker(readFileSync(articlesPage, 'utf8'), catalogHtml);

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (process.argv.includes('--check')) {
  const onDisk = readMap(articlesDir, '.html');
  for (const card of legacy) {
    if (!onDisk.has(`${card.slug}.html`)) fail(`Missing featured article articles/${card.slug}.html`);
    onDisk.delete(`${card.slug}.html`);
  }
  if (!mapsEqual(onDisk, articleFiles)) fail('Generated article pages are out of date. Run: npm run generate:articles');
  if (!mapsEqual(readMap(topicsDir, '.html'), topicFiles)) fail('Article topic indexes are out of date. Run: npm run generate:articles');
  if (!mapsEqual(readMap(indexDir, '.js'), chunks)) fail('Article index chunks are out of date. Run: npm run generate:articles');
  if (readFileSync(articlesPage, 'utf8') !== expectedArticlesPage) fail('articles.html catalog block is out of date. Run: npm run generate:articles');
  if (!existsSync(searchEntriesPath) || readFileSync(searchEntriesPath, 'utf8') !== searchJson) {
    fail('data/articles/search-entries.json is out of date. Run: npm run generate:articles');
  }
  const catalogSource = existsSync(catalogPath) ? readFileSync(catalogPath, 'utf8') : '';
  const catalogJson = catalogSource.match(/window\.SEARCH_CATALOG\s*=\s*(\[[\s\S]*\]);?\s*$/)?.[1];
  if (!catalogJson) fail('search catalog is missing; run npm run generate:search');
  const catalog = JSON.parse(catalogJson);
  const urls = new Set(catalog.map((entry) => entry.url));
  for (const entry of searchEntries) {
    if (!urls.has(entry.url)) fail(`search catalog is missing ${entry.url}. Run: npm run generate:search`);
  }
  console.log(`Article pages are current: ${legacy.length} featured + ${lessons.length} generated (${ordered.length} indexed), shortest lesson ${minWords} words.`);
} else {
  mkdirSync(dirname(searchEntriesPath), { recursive: true });
  for (const [name, source] of articleFiles) writeFileSync(join(articlesDir, name), source, 'utf8');
  const expectedNames = new Set([...articleFiles.keys(), ...legacy.map((card) => `${card.slug}.html`)]);
  for (const name of readdirSync(articlesDir)) {
    if (name.endsWith('.html') && !expectedNames.has(name)) rmSync(join(articlesDir, name));
  }
  writeExact(topicsDir, topicFiles);
  writeExact(indexDir, chunks);
  writeFileSync(searchEntriesPath, searchJson, 'utf8');
  if (readFileSync(articlesPage, 'utf8') !== expectedArticlesPage) writeFileSync(articlesPage, expectedArticlesPage, 'utf8');
  const tally = counts.map((entry) => `${entry.id}=${entry.count}`).join(', ');
  console.log(`Generated ${lessons.length} articles (${ordered.length} indexed: ${tally}). Next: npm run generate:search`);
}

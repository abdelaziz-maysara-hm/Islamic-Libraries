import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
import { loadFatwaCatalog } from './fatwa-catalog.mjs';

const root = resolve(import.meta.dirname, '..');
const jsRoot = join(root, 'assets', 'js');

function fail(message) {
  throw new Error(message);
}

function runBrowserDataFiles(files, initialWindow = {}) {
  const context = vm.createContext({ window: initialWindow, console });
  for (const file of files) {
    const source = readFileSync(join(jsRoot, file), 'utf8');
    new vm.Script(source, { filename: file }).runInContext(context);
  }
  return context.window;
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  values.forEach((value) => (seen.has(value) ? repeated.add(value) : seen.add(value)));
  return [...repeated];
}

const catalog = loadFatwaCatalog(root);
const fatwas = catalog.fatwas;
const categories = catalog.categories;

if (!fatwas.length) fail('No fatwas were loaded');
const duplicateFatwaIds = duplicates(fatwas.map((fatwa) => String(fatwa.id)));
if (duplicateFatwaIds.length) fail(`Duplicate fatwa IDs: ${duplicateFatwaIds.join(', ')}`);

const requiredFatwaFields = ['id', 'category', 'q', 'a', 'source', 'sourceUrl'];
for (const fatwa of fatwas) {
  const missing = requiredFatwaFields.filter((field) => !String(fatwa[field] ?? '').trim());
  if (missing.length) fail(`Fatwa ${fatwa.id ?? '(unknown)'} is missing: ${missing.join(', ')}`);
  if (!categories.has(fatwa.category)) fail(`Fatwa ${fatwa.id} uses unknown category: ${fatwa.category}`);
  try {
    const url = new URL(fatwa.sourceUrl);
    if (url.protocol !== 'https:') fail(`Fatwa ${fatwa.id} source URL must use HTTPS`);
  } catch {
    fail(`Fatwa ${fatwa.id} has an invalid source URL`);
  }
  if (fatwa.cat && fatwa.cat !== fatwa.category) fail(`Fatwa ${fatwa.id} cat does not match category`);
  if (String(fatwa.sourceUrl).startsWith('https://islamhouse.com/')) {
    if (!Array.isArray(fatwa.tags) || !fatwa.tags.length) fail(`Fatwa ${fatwa.id} is missing tags`);
    if (!/[\u0600-\u06FF]/.test(fatwa.q) || !/[\u0600-\u06FF]/.test(fatwa.a)) fail(`Fatwa ${fatwa.id} is not Arabic text`);
    if (fatwa.q.includes('\uFFFD') || fatwa.a.includes('\uFFFD')) fail(`Fatwa ${fatwa.id} has broken text`);
    if (fatwa.a.length < 40) fail(`Fatwa ${fatwa.id} answer is too short`);
    const sourceKey = fatwa.tags.find((tag) => String(tag).startsWith('islamhouse:'));
    if (!sourceKey) fail(`Fatwa ${fatwa.id} is missing its IslamHouse id`);
    const sourceId = sourceKey.slice('islamhouse:'.length);
    if (fatwa.sourceUrl !== `https://islamhouse.com/ar/fatwa/${sourceId}`) {
      fail(`Fatwa ${fatwa.id} source URL does not match ${sourceKey}`);
    }
  }
}
const islamhouseUrls = fatwas
  .map((fatwa) => fatwa.sourceUrl)
  .filter((url) => String(url).startsWith('https://islamhouse.com/'));
const duplicateIslamhouseUrls = duplicates(islamhouseUrls);
if (duplicateIslamhouseUrls.length) fail(`Duplicate IslamHouse URLs: ${duplicateIslamhouseUrls.join(', ')}`);

const homeSource = readFileSync(join(root, 'index.html'), 'utf8');
const advertisedFatwaCount = Number(homeSource.match(/<span class="count">(\d+)\+ فتوى<\/span>/)?.[1]);
if (!Number.isFinite(advertisedFatwaCount)) fail('Homepage fatwa count was not found');
if (advertisedFatwaCount !== fatwas.length) {
  fail(`Homepage advertises ${advertisedFatwaCount}+ fatwas, but the data files contain ${fatwas.length}`);
}

const bookWindow = runBrowserDataFiles(['books-extra.js'], { ALL_BOOKS: [] });
const localBooks = bookWindow.ALL_BOOKS || [];
const duplicateLocalBookIds = duplicates(localBooks.map((book) => String(book.id)));
if (duplicateLocalBookIds.length) fail(`Duplicate local book IDs: ${duplicateLocalBookIds.join(', ')}`);

const searchWindow = runBrowserDataFiles(['search-data.js']);
const searchEntries = searchWindow.SITE_INDEX || [];
const catalogWindow = runBrowserDataFiles(['search-catalog.js']);
const catalogEntries = catalogWindow.SEARCH_CATALOG || [];
const duplicateCatalogUrls = duplicates(catalogEntries.map((entry) => entry.url));
if (duplicateCatalogUrls.length) fail(`Duplicate generated search URLs: ${duplicateCatalogUrls.join(', ')}`);
for (const fatwa of fatwas) {
  const expectedUrl = `fatawa.html?fatwa=${encodeURIComponent(fatwa.id)}`;
  if (!catalogEntries.some((entry) => entry.url === expectedUrl)) fail(`Generated search catalog is missing fatwa ${fatwa.id}`);
}
const articleFiles = readdirSync(join(root, 'articles')).filter((file) => file.endsWith('.html'));

const inventory = {
  fatwas: fatwas.length,
  fatwaCategories: categories.size,
  localBookAdditions: localBooks.length,
  articles: articleFiles.length,
  searchEntries: searchEntries.length,
  generatedSearchEntries: catalogEntries.length,
};

if (process.argv.includes('--json')) console.log(JSON.stringify(inventory, null, 2));
else console.log(`Content inventory passed: ${inventory.fatwas} fatwas in ${inventory.fatwaCategories} categories, ${inventory.localBookAdditions} local book additions, ${inventory.articles} articles, ${inventory.searchEntries} curated search entries, ${inventory.generatedSearchEntries} generated catalog entries.`);

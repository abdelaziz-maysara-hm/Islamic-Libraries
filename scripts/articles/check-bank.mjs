import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LEGACY_CATEGORY_OVERRIDE, LEGACY_SECTION_CATEGORY } from './meta.mjs';
import { newSeen, validateLesson, wordCount } from './quality.mjs';

const root = resolve(import.meta.dirname, '../..');
const file = resolve(process.argv[2] || '');
if (!file.endsWith('.mjs')) {
  console.error('Usage: node scripts/articles/check-bank.mjs scripts/articles/banks/name.mjs');
  process.exit(1);
}
const quran = JSON.parse(readFileSync(resolve(root, 'data/quran/uthmani.json'), 'utf8'));
const html = readFileSync(resolve(root, 'articles.html'), 'utf8');
const seen = newSeen();
const pattern = /<h2 id="(articles-[^"]+)"|<a href="articles\/([a-z0-9-]+)\.html" class="cat-card">[\s\S]*?<h3>([^<]+)<\/h3>/g;
for (const match of html.matchAll(pattern)) {
  if (match[1]) {
    if (!LEGACY_SECTION_CATEGORY[match[1]]) throw new Error(match[1]);
    continue;
  }
  seen.slugs.add(match[2]);
  seen.titles.add(match[3].trim());
  if (LEGACY_CATEGORY_OVERRIDE[match[2]] && false) seen.slugs.add(match[2]);
}
const imported = await import(pathToFileURL(file).href);
if (!Array.isArray(imported.lessons)) throw new Error('missing lessons export');
let min = Infinity;
for (const lesson of imported.lessons) min = Math.min(min, validateLesson(lesson, quran, seen));
const byCategory = {};
for (const lesson of imported.lessons) byCategory[lesson.category] = (byCategory[lesson.category] || 0) + 1;
console.log(`${imported.lessons.length} lessons in ${file.split('/').pop()} (${JSON.stringify(byCategory)}), shortest ${min} words, sample lead words ${wordCount(imported.lessons[0]?.lead)}.`);

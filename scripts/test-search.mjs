import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const load = (name) => readFileSync(new URL('../assets/js/' + name, import.meta.url), 'utf8');
const main = load('main.js');
// Exercise the global search widget with the real curated and generated data.
const widget = main.slice(main.indexOf('  var ROOT = window.SITE_ROOT'), main.indexOf("  document.querySelectorAll('.faq-q')"));
assert(widget.includes("input.addEventListener('input'"), 'locate the global search widget');

function open({ root = '', deferCatalog = false } = {}) {
  const handlers = new Map();
  const attributes = new Map();
  const results = { innerHTML: '', setAttribute() {}, addEventListener() {},
    classList: { toggle() {} }, querySelectorAll() { return []; } };
  const input = {
    value: '', hasAttribute: (key) => attributes.has(key),
    setAttribute: (key, val) => attributes.set(key, val),
    closest: () => ({ querySelector: () => results }),
    dispatchEvent: ({ type }) => handlers.get(type)?.(),
    addEventListener: (event, callback) => handlers.set(event, callback)
  };
  let catalogScript;
  const document = {
    querySelectorAll: (selector) => selector === '[data-search-input]' ? [input] : [],
    addEventListener() {}, createElement: () => ({}),
    body: { appendChild(script) { catalogScript = script; } }
  };
  const window = { SITE_ROOT: root };
  const context = { document, window, Event };
  ['search-data.js', 'topics.js'].forEach((name) => runInNewContext(load(name), context));
  function loadCatalog() { runInNewContext(load('search-catalog.js'), context); }
  if (!deferCatalog) loadCatalog();
  runInNewContext(widget, context);
  function links() { return Array.from(results.innerHTML.matchAll(/<a href="([^"]+)"[^>]*>(.*?)<\/a>/g), ([, url, html]) => ({ url, html })); }
  return {
    type(query) { input.value = query; handlers.get('input')(); return links(); },
    links,
    closeState() { return attributes.get('aria-expanded'); },
    async finishCatalog() {
      handlers.get('focus')();
      assert.equal(catalogScript.src, root + 'assets/js/search-catalog.js');
      loadCatalog();
      catalogScript.onload();
      await Promise.resolve();
    },
    curated: window.SITE_INDEX
  };
}

test('exact titles lead to actual book pages, including Arabic diacritics and nested pages', () => {
  const home = open();
  for (const [query, id] of [['صحيح البخاري', 1], ['صَحِيحُ الْبُخَارِيِّ', 1], ['صحيح مسلم', 2], ['فقه السنة', 40], ['حصن المسلم', 108]]) {
    const found = home.type(query);
    assert.equal(found[0]?.url, 'kitab/' + id + '.html', query);
    assert.match(found[0].html, /كتاب - /, query);
  }
  assert.equal(open({ root: '../' }).type('صحيح البخاري')[0].url, '../kitab/1.html');
});

test('the curated hadith category is shown once, with a category label and its own title', () => {
  const home = open();
  const links = home.type('صحيح البخاري').filter((x) => x.url === 'books-hadith.html');
  assert.equal(links.length, 1);
  assert.match(links[0].html, /قسم - حديث.*فروع علم الحديث/);
  const sections = home.curated.filter((x) => x.type.startsWith('قسم - '));
  assert.equal(new Set(sections.map((x) => x.url)).size, sections.length);
  assert.ok(home.curated.every((x) => !x.type.startsWith('كتاب - ') || /^kitab\//.test(x.url)));
});

test('results re-rank after lazy catalog load, without mislabeling sections while waiting', async () => {
  const home = open({ deferCatalog: true });
  const waiting = home.type('صحيح البخاري');
  assert.ok(waiting.some((x) => x.url === 'books-hadith.html' && x.html.includes('قسم - حديث')));
  assert.ok(waiting.every((x) => !x.html.includes('كتاب - حديث')));
  await home.finishCatalog();
  assert.equal(home.links()[0]?.url, 'kitab/1.html');
});

test('topic cards, tools, videos and articles remain searchable; punctuation closes suggestions', () => {
  const home = open();
  assert.ok(home.type('أذكار الصباح والمساء').some((x) => x.url === 'adhkar/morning-evening.html'));
  assert.ok(home.type('حاسبة الزكاة').some((x) => x.url === 'tools.html'));
  assert.ok(home.type('تفسير سورة الفاتحة').some((x) => x.url === 'videos-tafsir.html#al-fatihah-ash-sharawi'));
  assert.ok(home.type('كيف تبدأ حفظ القرآن').some((x) => x.url === 'articles/how-to-start-memorizing-quran.html'));
  assert.equal(home.type('!!!').length, 0);
  assert.equal(home.closeState(), 'false');
});

test('app search lands on unique cards; category queries keep a section destination', () => {
  const home = open();
  for (const [query, fragment] of [['صلاة لانشر', 'salah-launcher'], ['Salah Launcher', 'salah-launcher'], ['Nafs', 'nafs-app'], ['Athan Pro', 'athan-pro'], ['Quran Majeed', 'quran-majeed']]) {
    assert.equal(home.type(query)[0]?.url, 'apps.html#' + fragment, query);
  }
  assert.ok(home.type('مواقيت الصلاة').some((x) => x.url === 'apps.html#sec-prayer-apps'));
  const appResults = home.curated.filter((x) => x.url.startsWith('apps.html#'));
  assert.equal(appResults.length, 26);
  assert.equal(new Set(appResults.map((x) => x.url)).size, appResults.length);
  const apps = readFileSync(new URL('../apps.html', import.meta.url), 'utf8');
  const ids = [...apps.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  for (const entry of appResults) {
    const fragment = entry.url.split('#')[1];
    assert.equal(ids.filter((id) => id === fragment).length, 1, entry.url);
  }
});

test('the four reviewed articles are linked in the static index and found by their Arabic topics', () => {
  const home = open();
  const index = readFileSync(new URL('../articles.html', import.meta.url), 'utf8');
  for (const [query, slug] of [
    ['تفسير سورة العصر', 'surah-103-al-asr'],
    ['تفسير سورة الكوثر', 'surah-108-al-kawthar'],
    ['تفسير سورة النصر', 'surah-110-an-nasr'],
    ['الدين النصيحة', 'ha-al-din-al-nasihah'],
  ]) {
    const url = 'articles/' + slug + '.html';
    assert.ok(home.type(query).some((result) => result.url === url), query);
    assert.ok(index.includes('href="' + url + '" class="cat-card"'), url);
  }
});

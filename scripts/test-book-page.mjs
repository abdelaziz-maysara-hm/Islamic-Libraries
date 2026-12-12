import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const urlScript = source('../assets/js/book-url.js');
const pageScript = source('../assets/js/book-page.js');
const staticHtml = source('../kitab/99.html').match(/<main id="bookPage">([\s\S]+?)<\/main>/)[1];
const book = { id: 99, title: 'بداية الهداية', author: 'أبو حامد الغزالي', category: 'aqeedah', shamela: '12718' };

function open({ path = '/kitab/99.html', search = '', ready = false, books = [] } = {}) {
  const location = { pathname: path, search, replace(url) { this.redirect = url; } };
  const window = { SITE_ROOT: path.includes('/kitab/') ? '../' : '', BOOKS_READY: ready, ALL_BOOKS: books };
  const head = [];
  const notices = [];
  const details = {
    querySelector: () => notices[0] ?? null,
    appendChild: (node) => notices.push(node),
  };
  const page = {
    innerHTML: staticHtml,
    querySelector(selector) { return selector === '.hero .wrap' ? details : null; },
  };
  const handlers = new Map();
  const document = {
    readyState: 'complete',
    getElementById: (id) => id === 'bookPage' ? page : null,
    createElement: () => ({ setAttribute(name, value) { this[name] = value; } }),
    querySelector: () => null,
    head: { appendChild: (node) => head.push(node) },
    addEventListener: (event, fn) => handlers.set(event, fn),
  };
  let timeout;
  const context = {
    window, document, location, URL, URLSearchParams,
    setTimeout(fn) { timeout = fn; return 1; },
    clearTimeout() { timeout = undefined; },
  };
  runInNewContext(urlScript + '\n' + pageScript, context);
  return {
    page, notices, head, location, window,
    expire() { timeout?.(); },
    loaded(allBooks) {
      window.BOOKS_READY = true;
      window.ALL_BOOKS = allBooks;
      const handler = handlers.get('books:ready');
      handlers.delete('books:ready');
      handler?.();
    },
  };
}

test('a failed or incomplete catalog preserves the static book page', () => {
  for (const books of [[], [{ ...book, id: 100 }]]) {
    const result = open({ ready: true, books });
    assert.equal(result.page.innerHTML, staticHtml);
    assert.equal(result.notices.length, 1);
    assert.equal(result.notices[0].role, 'status');
    assert.equal(result.head.length, 0);
  }
});

test('late data still renders the book after the fallback timeout', () => {
  const result = open();
  result.expire();
  assert.equal(result.page.innerHTML, staticHtml);
  assert.equal(result.notices.length, 1);
  result.loaded([book]);
  assert.match(result.page.innerHTML, /https:\/\/shamela\.ws\/book\/12718/);
  assert.equal(result.head.length, 1);
});

test('hydrated breadcrumbs go back to the site root and the path identifies the book', () => {
  const result = open({ ready: true, search: '?book=100', books: [book, { ...book, id: 100, title: 'ميزان العمل' }] });
  assert.match(result.page.innerHTML, /<h1>بداية الهداية<\/h1>/);
  assert.match(result.page.innerHTML, /href="\.\.\/books\.html"/);
  assert.match(result.page.innerHTML, /href="\.\.\/books-all\.html"/);
  assert.equal(JSON.parse(result.head[0].textContent).url, 'https://islamiclibraries.com/kitab/99.html');
});

test('both legacy query parameters still redirect to the static page', () => {
  for (const search of ['?book=99', '?id=99']) {
    assert.equal(open({ path: '/book.html', search }).location.redirect, 'kitab/99.html');
  }
});

test('mismatches cannot emit a reading link or structured source', () => {
  const result = open({ ready: true, books: [{ ...book, sourceStatus: 'mismatch' }] });
  assert.doesNotMatch(result.page.innerHTML, /shamela\.ws/);
  assert.match(result.page.innerHTML, /الرابط السابق غير مطابق/);
  assert.equal(JSON.parse(result.head[0].textContent).sameAs, undefined);
});

test('alternate catalog records are labeled, allowlisted, and not presented as the book text', () => {
  const externalSource = 'https://alminhaj.com/oYvzrG';
  const result = open({ ready: true, books: [{ ...book, shamela: undefined, externalSource, sourceKind: 'catalog' }] });
  assert.match(result.page.innerHTML, /بطاقة الكتاب لدى دار المنهاج/);
  assert.match(result.page.innerHTML, /https:\/\/alminhaj\.com\/oYvzrG/);
  assert.equal(JSON.parse(result.head[0].textContent).sameAs, undefined);
  for (const invalid of ['javascript:alert(1)', 'https://alminhaj.com@evil.test/', 'https://waqfeya.net.evil.test/books/42']) {
    const invalidResult = open({ ready: true, books: [{ ...book, shamela: undefined, externalSource: invalid }] });
    assert.doesNotMatch(invalidResult.page.innerHTML, /href="(?:https|javascript):/);
  }
});

test('catalog books without a static page render on the book shell', () => {
  const added = {
    id: 214,
    title: 'زاد الفقير',
    author: 'ابن الهمام',
    category: 'fiqh',
    externalSource: 'https://waqfeya.net/books/example',
    sourceReviewedOn: '2026-12-12',
    verified: true,
    pages: 12,
  };
  const result = open({ path: '/book.html', search: '?book=214', ready: true, books: [added] });
  assert.equal(result.location.redirect, undefined);
  assert.match(result.page.innerHTML, /<h1>زاد الفقير<\/h1>/);
  assert.match(result.page.innerHTML, /https:\/\/waqfeya\.net\/books\/example/);
  assert.match(result.page.innerHTML, /عدد الصفحات<\/span><strong>12<\/strong>/);
  assert.equal(JSON.parse(result.head[0].textContent).url, 'https://islamiclibraries.com/book.html?book=214');
});

test('uncertain attribution stays visible without an asserted schema author', () => {
  const result = open({ ready: true, books: [{
    ...book, author: 'نسبة مختلف فيها', uncertainAttribution: true, sourceNote: 'بيان <المصدر>',
  }] });
  assert.match(result.page.innerHTML, /نسبة مختلف فيها/);
  assert.match(result.page.innerHTML, /بيان &lt;المصدر&gt;/);
  assert.equal(JSON.parse(result.head[0].textContent).author, undefined);
  assert.match(JSON.parse(result.head[0].textContent).sameAs, /shamela\.ws/);
});

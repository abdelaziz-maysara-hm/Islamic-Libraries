import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outputDir = join(root, 'kitab');
const catalogPath = join(root, 'assets', 'js', 'search-catalog.js');
const directoryPath = join(root, 'books-all.html');
const directoryStart = '          <!-- BEGIN GENERATED BOOK DIRECTORY -->';
const directoryEnd = '          <!-- END GENERATED BOOK DIRECTORY -->';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function bookIdFromCatalogUrl(url) {
  const value = String(url || '');
  const kitab = value.match(/(?:^|\/)kitab\/([^/?#]+)\.html$/);
  if (kitab) return decodeURIComponent(kitab[1]);
  const query = value.match(/book\.html\?(?:book|id)=([^&#]+)$/);
  if (query) return decodeURIComponent(query[1]);
  return null;
}

function splitTitle(entryTitle) {
  const text = String(entryTitle || '').trim();
  const parts = text.split(/\s+—\s+/);
  if (parts.length >= 2) {
    return { title: parts[0].trim(), author: parts.slice(1).join(' — ').trim() };
  }
  return { title: text || 'كتاب', author: '' };
}

function categoryLabel(entryType) {
  const type = String(entryType || '');
  return type.replace(/^كتاب\s*-\s*/, '').trim() || 'كتب';
}

function renderPage(book) {
  const title = book.title;
  const author = book.author;
  const category = book.category;
  const id = book.id;
  const pageTitle = author
    ? `${title} — ${author} | المكتبات الإسلامية`
    : `${title} — المكتبات الإسلامية`;
  const description = book.uncertainAttribution
    ? `${title} — ${author} — بيانات المصدر في المكتبات الإسلامية.`
    : author
    ? `${title} لـ ${author} — كتاب في ${category} من فهرس المكتبات الإسلامية، مع بيانات المصدر ورابط القراءة عند توفره.`
    : `${title} — كتاب في ${category} من فهرس المكتبات الإسلامية، مع بيانات المصدر ورابط القراءة عند توفره.`;
  const canonical = `https://islamiclibraries.com/kitab/${encodeURIComponent(id)}.html`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: title,
    author: author && !book.uncertainAttribution ? { '@type': 'Person', name: author } : undefined,
    inLanguage: 'ar',
    url: canonical,
    description,
    isPartOf: { '@type': 'CollectionPage', url: 'https://islamiclibraries.com/books.html' },
  };
  if (!jsonLd.author) delete jsonLd.author;
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'الرئيسية',
        item: { '@id': 'https://islamiclibraries.com/', name: 'الرئيسية' },
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'الكتب',
        item: { '@id': 'https://islamiclibraries.com/books.html', name: 'الكتب' },
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: title,
        item: { '@id': canonical, name: title },
      },
    ],
  };

  const safeTitle = escapeHtml(title);
  const safeAuthor = escapeHtml(author);
  const safeCategory = escapeHtml(category);
  const safePageTitle = escapeHtml(pageTitle);
  const safeDescription = escapeHtml(description);
  const authorLine = author ? `<p style="font-size:16px">✍️ ${safeAuthor}</p>` : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${safePageTitle}</title>
<meta name="description" content="${safeDescription}">
<link rel="canonical" href="${canonical}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${safePageTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${safePageTitle}">
<meta name="twitter:description" content="${safeDescription}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@700;800;900&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@700;800;900&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet"></noscript>
<script src="../assets/js/theme-init.js"></script>
<link rel="stylesheet" href="../assets/css/style.css">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9572691438076734" crossorigin="anonymous"></script>
<style>
.books-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;}
.book-card-item{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 14px;display:flex;flex-direction:column;gap:6px;transition:transform .18s,box-shadow .18s;}
.book-card-item:hover{transform:translateY(-3px);box-shadow:var(--shadow);}
.book-cat-badge{font-size:10.5px;font-weight:800;padding:2px 9px;border-radius:20px;background:var(--teal-soft);color:var(--teal-deep);align-self:flex-start;}
.book-title{font-size:14.5px;font-weight:800;color:var(--teal-deep);font-family:'Cairo';line-height:1.4;}
.book-author{font-size:12px;color:var(--muted);}
.btn-calc{background:var(--teal-deep);color:var(--on-teal);border:none;padding:13px 22px;border-radius:10px;font-family:'Cairo';font-weight:700;font-size:14px;}
.btn-calc:hover{background:var(--teal);}
.fav-btn-page.is-fav{background:var(--gold-soft);border-color:var(--gold);}
.crumb{font-size:12.5px;color:var(--muted);display:block;margin-bottom:8px;}
.crumb a{color:var(--teal);}
.book-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;align-items:center;}
.book-secondary-btn{padding:12px 18px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--text);cursor:pointer;font-family:'Cairo',sans-serif;font-weight:700;font-size:14px;}
.book-secondary-btn:hover{background:var(--teal-soft);border-color:var(--teal);}
.book-source-panel{max-width:760px;margin:22px 0 0;padding:18px;border:1px solid var(--line);border-radius:14px;background:var(--card);text-align:right;}
.book-source-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;}
.book-source-item span{display:block;font-size:11.5px;color:var(--muted);margin-bottom:4px;}
.book-source-item strong{font-size:13px;color:var(--text);}
.book-reader-note{max-width:760px;margin:14px 0 0;padding:13px 16px;border-right:4px solid var(--gold);border-radius:10px;background:var(--teal-soft);color:var(--text);font-size:13px;line-height:1.8;text-align:right;}
@media(max-width:680px){.book-source-grid{grid-template-columns:1fr;}.book-actions>*{width:100%;text-align:center;}}
</style>
<script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(breadcrumbs, null, 2)}
</script>
</head>
<body>
<header>
  <div class="wrap nav">
    <a href="../index.html" class="logo">المكتبات الإسلامية</a>
    <nav class="nav-links">
      <a href="../index.html">الرئيسية</a>
      <a href="../quran.html">القرآن الكريم</a>
      <a href="../books.html" class="active">الكتب</a>
      <a href="../videos.html">الدروس المرئية</a>
      <a href="../fatawa.html">الفتاوى</a>
      <a href="../tools.html">أدوات</a>
      <a href="../glossary.html">القاموس</a>
      <a href="../apps.html">تطبيقات مفيدة</a>
      <a href="../favorites.html">المفضلة</a>
      <a href="../articles.html">المقالات</a>
    </nav>
    <div class="search-box">
      <input type="text" data-search-input placeholder="ابحث في المكتبة...">
      <span class="icon">🔍</span>
      <div class="search-results"></div>
    </div>
    <button class="menu-btn" id="menuBtn" aria-label="افتح القائمة">☰</button>
  </div>
  <div class="mobile-menu" id="mobileMenu">
    <a href="../index.html">الرئيسية</a>
    <a href="../quran.html">القرآن الكريم</a>
    <a href="../books.html">الكتب</a>
    <a href="../videos.html">الدروس المرئية</a>
    <a href="../fatawa.html">الفتاوى</a>
    <a href="../tools.html">أدوات</a>
    <a href="../glossary.html">القاموس</a>
    <a href="../apps.html">تطبيقات مفيدة</a>
    <a href="../favorites.html">المفضلة</a>
    <a href="../articles.html">المقالات</a>
  </div>
</header>
<main id="bookPage">
  <section class="hero" style="padding-bottom:10px">
    <div class="wrap">
      <span class="crumb"><a href="../books.html">الكتب</a> ← <a href="../books-all.html">الكل</a> ← ${safeTitle}</span>
      <span class="eyebrow">${safeCategory}</span>
      <h1>${safeTitle}</h1>
      ${authorLine}
      <p>صفحة فهرسة هذا الكتاب في المكتبات الإسلامية: بيانات العنوان والمؤلف والتصنيف، ورابط القراءة في المصدر عند توفره.</p>
    </div>
  </section>
</main>
<footer>
  <div class="wrap">
    <div class="footer-grid">
      <a href="../index.html" class="logo">المكتبات الإسلامية</a>
      <div class="footer-links">
        <a href="../books.html">الكتب</a>
        <a href="../books-all.html">كل الكتب</a>
        <a href="../favorites.html">المفضلة</a>
        <a href="../apps.html">تطبيقات مفيدة</a>
        <a href="../articles.html">المقالات</a>
        <a href="../about.html">عن الموقع</a>
        <a href="../privacy.html">سياسة الخصوصية</a>
        <a href="../terms.html">شروط الاستخدام</a>
        <a href="../contact.html">تواصل معنا</a>
      </div>
    </div>
    <div class="footer-bottom">© 2026 المكتبات الإسلامية — لخدمة طلاب العلم — محتوى حر، وقد يحتوي الموقع على إعلانات لدعم استمراره</div>
  </div>
</footer>
<script>window.SITE_ROOT = "../";</script>
<script src="../assets/js/search-data.js"></script>
<script src="../assets/js/topics.js"></script>
<script src="../assets/js/books-data.js?v=20261119"></script>
<script src="../assets/js/favorites.js"></script>
<script src="../assets/js/book-url.js"></script>
<script src="../assets/js/main.js"></script>
<script src="../assets/js/book-page.js?v=20261119"></script>
</body>
</html>
`;
}

if (!existsSync(catalogPath)) throw new Error('assets/js/search-catalog.js is missing');
const catalogSource = readFileSync(catalogPath, 'utf8');
const catalogJson = catalogSource.match(/window\.SEARCH_CATALOG\s*=\s*(\[[\s\S]*\]);?\s*$/)?.[1];
if (!catalogJson) throw new Error('Could not parse window.SEARCH_CATALOG');
const catalog = JSON.parse(catalogJson);

const books = [];
const seen = new Set();
for (const entry of catalog) {
  const id = bookIdFromCatalogUrl(entry.url);
  if (!id) continue;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error(`Unsafe book id in catalog: ${id}`);
  }
  if (seen.has(id)) throw new Error(`Duplicate book id in catalog: ${id}`);
  seen.add(id);
  const { title, author } = splitTitle(entry.title);
  books.push({
    id,
    title,
    author,
    category: categoryLabel(entry.type),
    uncertainAttribution: entry.uncertainAttribution === true,
  });
}

if (!books.length) throw new Error('No book entries found in the search catalog');

function renderDirectory(books) {
  const byCategory = new Map();
  for (const book of books) {
    if (!byCategory.has(book.category)) byCategory.set(book.category, []);
    byCategory.get(book.category).push(book);
  }
  return [...byCategory.entries()].map(([category, entries]) => [
    '          <section>',
    `            <h2>${escapeHtml(category)}</h2>`,
    '            <ul>',
    ...entries.map(book => `              <li><a href="kitab/${encodeURIComponent(book.id)}.html">${escapeHtml(book.title)}</a>${book.author ? ` <span>— ${escapeHtml(book.author)}</span>` : ''}</li>`),
    '            </ul>',
    '          </section>',
  ].join('\n')).join('\n');
}

const directorySource = readFileSync(directoryPath, 'utf8');
const directoryLines = directorySource.split('\n');
const start = directoryLines.indexOf(directoryStart);
const end = directoryLines.indexOf(directoryEnd);
if (start < 0 || end <= start || start !== directoryLines.lastIndexOf(directoryStart) ||
    end !== directoryLines.lastIndexOf(directoryEnd)) {
  throw new Error('Expected exactly one pair of book directory markers');
}
directoryLines.splice(start + 1, end - start - 1, renderDirectory(books));
const expectedDirectory = directoryLines.join('\n');

const expected = new Map(books.map((book) => [`${book.id}.html`, renderPage(book)]));

if (process.argv.includes('--check')) {
  const existing = existsSync(outputDir)
    ? readdirSync(outputDir).filter((name) => name.endsWith('.html'))
    : [];
  const expectedNames = [...expected.keys()].sort();
  const existingNames = existing.sort();
  if (existingNames.join('\n') !== expectedNames.join('\n')) {
    console.error('kitab/ pages are out of date. Run: npm run generate:book-pages');
    process.exit(1);
  }
  for (const [name, source] of expected) {
    const current = readFileSync(join(outputDir, name), 'utf8');
    if (current !== source) {
      console.error(`kitab/${name} is out of date. Run: npm run generate:book-pages`);
      process.exit(1);
    }
  }
  if (directorySource !== expectedDirectory) {
    console.error('books-all.html directory is out of date. Run: npm run generate:book-pages');
    process.exit(1);
  }
  console.log(`Book pages and directory are current: ${expected.size} pages.`);
} else {
  if (existsSync(outputDir)) {
    for (const name of readdirSync(outputDir)) {
      if (name.endsWith('.html')) rmSync(join(outputDir, name));
    }
  } else {
    mkdirSync(outputDir, { recursive: true });
  }
  for (const [name, source] of expected) {
    writeFileSync(join(outputDir, name), source, 'utf8');
  }
  if (directorySource !== expectedDirectory) writeFileSync(directoryPath, expectedDirectory, 'utf8');
  console.log(`Generated ${expected.size} book pages in kitab/ and the static directory.`);
}

import { ARTICLE_DATE, ARTICLE_DATE_LABEL, categoryLabel, CATEGORY_BY_ID } from './meta.mjs';
import { ayahText } from './quality.mjs';

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function jsonLdScript(data) {
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function chrome(prefix) {
  const p = prefix;
  return {
    header: `<header>
  <div class="wrap nav">
    <a href="${p}index.html" class="logo">المكتبات الإسلامية</a>
    <nav class="nav-links">
      <a href="${p}index.html">الرئيسية</a>
      <a href="${p}quran.html">القرآن الكريم</a>
      <a href="${p}books.html">الكتب</a>
      <a href="${p}videos.html">الدروس المرئية</a>
      <div class="nav-drop">
      <a href="${p}fatawa.html">الفتاوى ▾</a>
      <div class="nav-drop-menu">
        <a href="${p}fatawa.html#sec-taharah">الطهارة</a>
        <a href="${p}fatawa.html#sec-ibadat">الصلاة والعبادات</a>
        <a href="${p}fatawa.html#sec-muamalat">المعاملات</a>
        <a href="${p}fatawa.html#sec-usra">الأسرة والزواج</a>
        <a href="${p}fatawa.html#sec-adab">الآداب العامة</a>
        <a href="${p}fatawa.html#sec-asriya">قضايا معاصرة</a>
      </div>
    </div>
      <a href="${p}tools.html">أدوات</a>
      <a href="${p}glossary.html">القاموس</a>
      <a href="${p}apps.html">تطبيقات مفيدة</a>
      <a href="${p}articles.html" class="active" aria-current="page">المقالات</a>
    </nav>
    <div class="search-box">
      <input type="text" data-search-input placeholder="ابحث في الموقع...">
      <span class="icon">🔍</span>
      <div class="search-results"></div>
    </div>
    <button class="menu-btn" id="menuBtn" aria-label="افتح القائمة">☰</button>
  </div>
  <div class="mobile-menu" id="mobileMenu">
    <a href="${p}index.html">الرئيسية</a>
    <a href="${p}quran.html">القرآن الكريم</a>
    <a href="${p}books.html">الكتب</a>
    <a href="${p}videos.html">الدروس المرئية</a>
    <a href="${p}fatawa.html">الفتاوى</a>
    <a href="${p}tools.html">أدوات</a>
    <a href="${p}glossary.html">القاموس</a>
    <a href="${p}apps.html">تطبيقات مفيدة</a>
    <a href="${p}articles.html" class="active" aria-current="page">المقالات</a>
  </div>
</header>`,
    footer: `<footer>
  <div class="wrap">
    <div class="footer-grid">
      <a href="${p}index.html" class="logo">المكتبات الإسلامية</a>
      <div class="footer-links">
        <a href="${p}quran.html">القرآن الكريم</a>
        <a href="${p}books.html">الكتب</a>
        <a href="${p}videos.html">الدروس المرئية</a>
        <a href="${p}fatawa.html">الفتاوى</a>
        <a href="${p}tools.html">أدوات</a>
        <a href="${p}glossary.html">القاموس</a>
        <a href="${p}apps.html">تطبيقات مفيدة</a>
        <a href="${p}articles.html">المقالات</a>
        <a href="${p}about.html">عن الموقع</a>
        <a href="${p}privacy.html">سياسة الخصوصية</a>
        <a href="${p}terms.html">شروط الاستخدام</a>
        <a href="${p}contact.html">تواصل معنا</a>
      </div>
    </div>
    <div class="footer-bottom">© 2026 المكتبات الإسلامية — لخدمة طلاب العلم — محتوى حر، وقد يحتوي الموقع على إعلانات لدعم استمراره</div>
  </div>
</footer>
<script>window.SITE_ROOT = "${p}";</script>
<script src="${p}assets/js/search-data.js"></script>
<script src="${p}assets/js/topics.js"></script>
<script src="${p}assets/js/main.js"></script>
<script data-goatcounter="https://princezizo.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`,
  };
}

function head({ title, description, canonical, extraJsonLd }) {
  const pageTitle = `${title} — المكتبات الإسلامية`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(pageTitle)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="article">
<meta property="og:title" content="${escapeHtml(pageTitle)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escapeHtml(pageTitle)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@700;800;900&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@700;800;900&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet"></noscript>
<script src="../assets/js/theme-init.js"></script>
<link rel="stylesheet" href="../assets/css/style.css">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9572691438076734" crossorigin="anonymous"></script>
${extraJsonLd}
</head>`;
}

function quoteBlock(quran, surah, ayah, surahName) {
  const text = ayahText(quran, surah, ayah);
  return `<blockquote>
  <p class="ayah-inline">﴿${escapeHtml(text)}﴾</p>
  <p>[${escapeHtml(surahName)}: ${ayah}]</p>
</blockquote>`;
}

export function renderArticle(lesson, quran, links) {
  const category = CATEGORY_BY_ID.get(lesson.category);
  const canonical = `https://islamiclibraries.com/articles/${lesson.slug}.html`;
  const crumbName = lesson.title;
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: { '@id': 'https://islamiclibraries.com/', name: 'الرئيسية' } },
      { '@type': 'ListItem', position: 2, name: 'المقالات', item: { '@id': 'https://islamiclibraries.com/articles.html', name: 'المقالات' } },
      { '@type': 'ListItem', position: 3, name: category.label, item: { '@id': `https://islamiclibraries.com/articles/topics/${lesson.category}.html`, name: category.label } },
      { '@type': 'ListItem', position: 4, name: crumbName, item: { '@id': canonical, name: crumbName } },
    ],
  };
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    mainEntityOfPage: canonical,
    headline: lesson.title,
    description: lesson.description,
    inLanguage: 'ar',
    datePublished: ARTICLE_DATE,
    dateModified: ARTICLE_DATE,
    author: { '@type': 'Organization', name: 'المكتبات الإسلامية', url: 'https://islamiclibraries.com/' },
    publisher: { '@type': 'Organization', name: 'المكتبات الإسلامية', url: 'https://islamiclibraries.com/' },
    isPartOf: { '@id': 'https://islamiclibraries.com/#website' },
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: lesson.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
  const quotes = (lesson.quotes || []).map(([surah, ayah]) => quoteBlock(quran, surah, ayah, links.surahName(surah))).join('\n');
  const hadith = lesson.hadith
    ? `<h2>نص الحديث</h2>
<blockquote><p>${escapeHtml(lesson.hadith.matn)}</p></blockquote>
<p><strong>التخريج:</strong> ${escapeHtml(lesson.hadith.grade)}. لم يُذكر في هذا المقال حديث خارج الصحيحين.</p>`
    : '';
  const readSurah = lesson.surah
    ? `<p><a href="../quran.html?surah=${lesson.surah}">اقرأ سورة ${escapeHtml(links.surahName(lesson.surah))} في المصحف</a></p>`
    : '';
  const related = [
    links.prev ? `<a href="${links.prev.slug}.html">${escapeHtml(links.prev.title)}</a>` : '',
    links.next ? `<a href="${links.next.slug}.html">${escapeHtml(links.next.title)}</a>` : '',
  ].filter(Boolean);
  const { header, footer } = chrome('../');
  const body = `${head({
    title: lesson.title,
    description: lesson.description,
    canonical,
    extraJsonLd: `${jsonLdScript(articleLd)}\n${jsonLdScript(breadcrumbs)}\n${jsonLdScript(faqLd)}`,
  })}
<body>
${header}
<main>
<section class="hero" style="padding-bottom:10px;">
  <div class="wrap">
    <span class="crumb"><a href="../index.html">الرئيسية</a> ← <a href="../articles.html">المقالات</a> ← <a href="topics/${lesson.category}.html">${escapeHtml(category.label)}</a> ← ${escapeHtml(crumbName)}</span>
    <span class="eyebrow">${escapeHtml(lesson.eyebrow || category.eyebrow)}</span>
    <h1>${escapeHtml(lesson.title)}</h1>
    <p>${escapeHtml(lesson.description)}</p>
  </div>
</section>
<section style="padding-top:10px;">
  <div class="wrap">
    <article class="article-body">
      <p>${escapeHtml(lesson.lead)}</p>
      ${lesson.context ? `<p>${escapeHtml(lesson.context)}</p>` : ''}
      ${hadith}
      ${quotes ? `<h2>الآيات</h2>\n${quotes}` : ''}
      ${readSurah}
      <h2>بيان المعنى</h2>
      ${lesson.points.map((point) => `<p>${escapeHtml(point)}</p>`).join('\n')}
      <h2>العمل بهذا المعنى</h2>
      <p>${escapeHtml(lesson.practice)}</p>
      <h2>أسئلة شائعة</h2>
      ${lesson.faqs.map((faq) => `<h3>${escapeHtml(faq.q)}</h3>\n<p>${escapeHtml(faq.a)}</p>`).join('\n')}
      <h2>المراجع</h2>
      <ul>
        ${lesson.sources.map((source) => `<li>${escapeHtml(source)}</li>`).join('\n        ')}
      </ul>
      <p class="note">نُشر في <time datetime="${ARTICLE_DATE}">${ARTICLE_DATE_LABEL}</time>. هذا المقال للتعليم والتوعية العامة، وليس فتوى. للمسائل الخاصة يُرجى الرجوع إلى أهل العلم الموثوقين أو دار الإفتاء في بلدك. نص الآيات برواية حفص عن عاصم.</p>
      ${related.length ? `<p>مقالات قريبة: ${related.join(' · ')}</p>` : ''}
      <p class="article-back"><a href="topics/${lesson.category}.html">فهرس ${escapeHtml(category.label)}</a> · <a href="../articles.html">← كل المقالات</a></p>
    </article>
  </div>
</section>
</main>
${footer}
</body>
</html>
`;
  return body;
}

export function renderTopicPage(category, articles) {
  const canonical = `https://islamiclibraries.com/articles/topics/${category.id}.html`;
  const description = `فهرس مقالات ${category.label} في المكتبات الإسلامية: ${articles.length} مقالًا تعليميًا بروابط مباشرة، مع الاعتماد على القرآن والصحيحين.`;
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: { '@id': 'https://islamiclibraries.com/', name: 'الرئيسية' } },
      { '@type': 'ListItem', position: 2, name: 'المقالات', item: { '@id': 'https://islamiclibraries.com/articles.html', name: 'المقالات' } },
      { '@type': 'ListItem', position: 3, name: category.label, item: { '@id': canonical, name: category.label } },
    ],
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: category.label,
    numberOfItems: articles.length,
    itemListElement: articles.map((article, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `https://islamiclibraries.com/articles/${article.slug}.html`,
      name: article.title,
    })),
  };
  const { header, footer } = chrome('../../');
  const headHtml = head({
    title: category.label,
    description,
    canonical,
    extraJsonLd: `${jsonLdScript(breadcrumbs)}\n${jsonLdScript(itemList)}`,
  }).replaceAll('../assets/', '../../assets/').replace('content="article"', 'content="website"');
  return `${headHtml}
<body>
${header}
<main>
<section class="hero" style="padding-bottom:10px;">
  <div class="wrap">
    <span class="crumb"><a href="../../index.html">الرئيسية</a> ← <a href="../../articles.html">المقالات</a> ← ${escapeHtml(category.label)}</span>
    <span class="eyebrow">فهرس المقالات</span>
    <h1>${escapeHtml(category.label)}</h1>
    <p>${escapeHtml(description)}</p>
  </div>
</section>
<section style="padding-top:10px;">
  <div class="wrap">
    <ul class="article-index-list">
      ${articles.map((article) => `<li><a href="../${article.slug}.html">${escapeHtml(article.title)}</a><p>${escapeHtml(article.description)}</p></li>`).join('\n      ')}
    </ul>
    <p class="article-back"><a href="../../articles.html">← كل المقالات</a></p>
  </div>
</section>
</main>
${footer.replaceAll('src="../../assets/', 'src="../../assets/')}
</body>
</html>
`;
}

export function catalogParagraph(total, legacyCount, counts) {
  const links = counts.map((entry) => `<li><a href="articles/topics/${entry.id}.html">${escapeHtml(entry.label)} (${entry.count})</a></li>`).join('\n        ');
  return `<section id="article-catalog" style="padding-top:10px;">
  <div class="wrap">
    <h2>فهرس المقالات الكامل</h2>
    <p>يضم الموقع <strong>${total}</strong> مقالًا تعليميًا. المقالات المختارة في الأعلى باقية كما هي وعددها ${legacyCount}، وبقية الفهرس في الصفحات المستقلة. البحث والتصفية يعملان من البيانات المجزّأة دون تحميل متن المقالات في هذه الصفحة.</p>
    <ul class="article-static-links">
        ${links}
    </ul>
    <form class="article-tools" id="articleCatalogForm" action="articles.html#article-catalog">
      <label class="sr-only" for="articleQuery">ابحث في المقالات</label>
      <input id="articleQuery" name="q" type="search" placeholder="ابحث في عنوان المقال أو وصفه" autocomplete="off">
      <label class="sr-only" for="articleTopic">الموضوع</label>
      <select id="articleTopic" name="topic">
        <option value="">كل الموضوعات</option>
        ${counts.map((entry) => `<option value="${entry.id}">${escapeHtml(entry.label)}</option>`).join('\n        ')}
      </select>
    </form>
    <p id="articleCatalogStatus" role="status" aria-live="polite">جارٍ تحميل فهرس المقالات…</p>
    <div id="articleCatalogGrid" class="grid grid-3"></div>
    <nav id="articleCatalogPager" class="pagination" aria-label="صفحات فهرس المقالات"></nav>
  </div>
</section>`;
}

export { categoryLabel };

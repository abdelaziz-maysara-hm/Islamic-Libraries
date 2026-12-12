/* =============================================================
   صفحة تفاصيل الكتاب — kitab/{id}.html
   الكتاب 1..213: book.html?book=N يحوّل إلى الصفحة الثابتة.
   كتب الفهرس الموسّع تُعرض هنا على book.html?book=N دون ملف ثابت.
   ============================================================= */
(function () {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function catLabel(id) {
    const cats = window.BOOKS_CATEGORIES || [];
    const c = cats.find(function (x) { return x.id === id; });
    return c ? (c.icon + ' ' + c.label) : id;
  }

  function readingSource(book) {
    if (book.sourceStatus === 'mismatch') return null;
    if (/^\d+$/.test(String(book.shamela || ''))) {
      return { label: 'المكتبة الشاملة', url: 'https://shamela.ws/book/' + book.shamela };
    }
    if (!book.externalSource) return null;
    const sources = new Map([
      ['waqfeya.net', ['المكتبة الوقفية', '/books/']],
      ['amgadcenter.com', ['فهارس المخطوطات', '/faharas/']],
      ['alminhaj.com', ['دار المنهاج', '/']],
      ['sarhaan.com', ['موقع هيثم سرحان', '/ab/']],
      ['ketabonline.com', ['كتاب أونلاين', '/ar/books/']],
    ]);
    try {
      const url = new URL(book.externalSource);
      const source = sources.get(url.hostname);
      if (url.protocol !== 'https:' || url.port || url.username || url.password ||
          !source || !url.pathname.startsWith(source[1])) return null;
      return { label: source[0], url: url.href, catalogOnly: book.sourceKind === 'catalog' };
    } catch (_) {
      return null;
    }
  }

  function showCatalogNotice(root) {
    const details = root.querySelector('.hero .wrap');
    if (!details || details.querySelector('.book-catalog-notice')) return;
    const notice = document.createElement('p');
    notice.className = 'book-reader-note book-catalog-notice';
    notice.setAttribute('role', 'status');
    notice.textContent = 'تعذّر تحميل التفاصيل الإضافية من الفهرس الآن. بيانات الكتاب الأساسية ما زالت متاحة.';
    details.appendChild(notice);
  }

  function render() {
    const root = document.getElementById('bookPage');
    if (!root || !window.ILBookUrl) return;

    const books = window.ALL_BOOKS || [];
    const id = window.ILBookUrl.idFromLocation();
    const isShell = window.ILBookUrl.isBookShell();
    if (isShell && id && window.ILBookUrl.hasStaticPage(id)) {
      location.replace(window.ILBookUrl.href(id));
      return;
    }
    const book = books.find(function (b) { return String(b.id) === String(id); });
    const siteRoot = escapeHtml(window.SITE_ROOT || '');
    const catalogHref = siteRoot + 'books-all.html';

    if (!book) {
      if (!isShell) {
        showCatalogNotice(root);
        return;
      }
      root.innerHTML =
        '<div class="wrap" style="padding:40px 20px;text-align:center">' +
        '<h1>الكتاب غير موجود</h1>' +
        '<p style="color:var(--muted)">تأكد من الرابط أو ارجع لقائمة الكتب.</p>' +
        '<p style="margin-top:16px"><a href="' + catalogHref + '" style="color:var(--teal);font-weight:700">تصفح كل الكتب ←</a></p>' +
        (window.BOOKS_CHUNKS_OK === false ? '<p>تعذّر تحميل جزء من الفهرس الموسّع. أعد المحاولة.</p>' : '') +
        '</div>';
      return;
    }

    const safeTitle = escapeHtml(book.title);
    const safeAuthor = escapeHtml(book.author);
    const safeCategory = escapeHtml(catLabel(book.category));
    const source = readingSource(book);
    const sourceStatus = book.sourceStatus === 'mismatch' ? 'الرابط السابق غير مطابق — المصدر قيد التحقق'
      : source ? (book.sourceReviewedOn ? 'تمت مراجعة بيانات المصدر بتاريخ ' + book.sourceReviewedOn : 'مدرج — بانتظار التحقق اليدوي')
      : 'لا يوجد رابط قراءة';
    const pageUrl = (window.ILBookUrl && window.ILBookUrl.canonical(book.id))
      || ('https://islamiclibraries.com/kitab/' + encodeURIComponent(String(book.id)) + '.html');
    function bookHref(bookId) {
      return window.ILBookUrl.href(bookId);
    }
    const pagesValue = Number.isInteger(book.pages) && book.pages > 0 ? book.pages : 0;
    const pageDescription = book.title + ' — ' + book.author + ' — بيانات الكتاب والمصدر وكتب ذات صلة في المكتبات الإسلامية.';

    document.title = book.title + ' — ' + book.author + ' | المكتبات الإسلامية';
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', pageDescription);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', pageUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', pageUrl);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', book.title + ' — المكتبات الإسلامية');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) ogDescription.setAttribute('content', pageDescription);

    const structured = document.createElement('script');
    structured.type = 'application/ld+json';
    structured.id = 'bookStructuredData';
    structured.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: book.title,
      author: book.uncertainAttribution ? undefined : { '@type': 'Person', name: book.author },
      genre: catLabel(book.category),
      url: pageUrl,
      inLanguage: 'ar',
      sameAs: source && !source.catalogOnly ? source.url : undefined,
      isPartOf: { '@type': 'CollectionPage', url: 'https://islamiclibraries.com/books.html' }
    });
    document.head.appendChild(structured);

    const isFav = window.ILFavorites && window.ILFavorites.isFavorite('book', book.id);
    const byAuthor = (book.uncertainAttribution ? [] : books)
      .filter(function (b) { return b.author === book.author && b.id !== book.id; })
      .slice(0, 6);
    const related = books
      .filter(function (b) { return b.category === book.category && b.id !== book.id && b.author !== book.author; })
      .slice(0, 6);

    if (window.ILFavorites) {
      window.ILFavorites.addRecent('book', book.id, {
        title: book.title,
        author: book.author,
        category: book.category,
        shamela: book.shamela
      });
    }

    let byAuthorHtml = '';
    if (byAuthor.length) {
      byAuthorHtml = '<div class="section-head"><span class="eyebrow">لنفس المؤلف</span><h2>كتب أخرى لـ' + safeAuthor + '</h2></div>' +
        '<div class="books-grid">' +
        byAuthor.map(function (b) {
          return '<a class="book-card-item" href="' + bookHref(b.id) + '" style="text-decoration:none">' +
            '<span class="book-cat-badge">' + escapeHtml(catLabel(b.category)) + '</span>' +
            '<span class="book-title">' + escapeHtml(b.title) + '</span>' +
            '<span class="book-author">✍️ ' + escapeHtml(b.author) + '</span>' +
            '</a>';
        }).join('') +
        '</div>';
    }

    let relatedHtml = '';
    if (related.length) {
      relatedHtml = '<div class="section-head" style="margin-top:36px"><span class="eyebrow">من نفس القسم</span><h2>كتب ذات صلة</h2></div>' +
        '<div class="books-grid">' +
        related.map(function (b) {
          return '<a class="book-card-item" href="' + bookHref(b.id) + '" style="text-decoration:none">' +
            '<span class="book-cat-badge">' + escapeHtml(catLabel(b.category)) + '</span>' +
            '<span class="book-title">' + escapeHtml(b.title) + '</span>' +
            '<span class="book-author">✍️ ' + escapeHtml(b.author) + '</span>' +
            '</a>';
        }).join('') +
        '</div>';
    }

    root.innerHTML =
      '<section class="hero" style="padding-bottom:10px">' +
      '<div class="wrap">' +
      '<span class="crumb"><a href="' + siteRoot + 'books.html">الكتب</a> ← <a href="' + catalogHref + '">الكل</a> ← ' + safeTitle + '</span>' +
      '<span class="eyebrow">' + safeCategory + '</span>' +
      '<h1>' + safeTitle + '</h1>' +
      '<p style="font-size:16px">✍️ ' + safeAuthor + '</p>' +
      '<div class="book-actions">' +
      (source ? '<a class="btn-calc" style="text-decoration:none;display:inline-block" href="' + escapeHtml(source.url) + '" target="_blank" rel="noopener noreferrer">📖 ' + escapeHtml(source.catalogOnly ? 'بطاقة الكتاب لدى ' + source.label : 'افتح الكتاب في ' + source.label) + '</a>' : '') +
      '<button type="button" class="fav-btn-page book-secondary-btn' + (isFav ? ' is-fav' : '') + '" id="bookFavBtn">' +
      (isFav ? '♥ في المفضلة' : '♡ أضف للمفضلة') +
      '</button>' +
      '<button type="button" class="book-secondary-btn" id="bookShareBtn">↗ مشاركة الكتاب</button>' +
      '</div>' +
      '<div class="book-source-panel" aria-label="بيانات مصدر الكتاب">' +
      '<div class="book-source-grid">' +
      '<div class="book-source-item"><span>المصدر</span><strong>' + escapeHtml(source ? source.label : 'غير متاح حاليًا') + '</strong></div>' +
      '<div class="book-source-item"><span>حالة الرابط</span><strong>' + escapeHtml(sourceStatus) + '</strong></div>' +
      (pagesValue ? '<div class="book-source-item"><span>عدد الصفحات</span><strong>' + String(pagesValue) + '</strong></div>' : '') +
      '<div class="book-source-item"><span>القراءة داخل الموقع</span><strong>غير متاحة حاليًا</strong></div>' +
      '</div>' +
      (book.sourceNote ? '<p class="book-reader-note">' + escapeHtml(book.sourceNote) + '</p>' : '') +
      '</div>' +
      '<p class="book-reader-note"><strong>لماذا يفتح المصدر خارجيًا؟</strong> المكتبات الإسلامية تعرض بيانات الكتاب، ولا تستضيف نصه هنا.</p>' +
      '</div></section>' +
      '<section style="padding-top:10px"><div class="wrap">' + byAuthorHtml + relatedHtml + '</div></section>';

    const shareBtn = document.getElementById('bookShareBtn');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        const shareData = { title: book.title + ' — المكتبات الإسلامية', text: book.title + ' لـ ' + book.author, url: pageUrl };
        if (navigator.share) {
          navigator.share(shareData).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pageUrl).then(function () {
            shareBtn.textContent = '✓ تم نسخ الرابط';
            setTimeout(function () { shareBtn.textContent = '↗ مشاركة الكتاب'; }, 1800);
          }).catch(function () {});
        }
      });
    }

    const favBtn = document.getElementById('bookFavBtn');
    if (favBtn && window.ILFavorites) {
      favBtn.addEventListener('click', function () {
        const added = window.ILFavorites.toggle('book', book.id, {
          title: book.title,
          author: book.author,
          category: book.category,
          shamela: book.shamela
        });
        favBtn.textContent = added ? '♥ في المفضلة' : '♡ أضف للمفضلة';
        favBtn.classList.toggle('is-fav', added);
      });
    }
  }

  function boot() {
    var shellId = window.ILBookUrl && window.ILBookUrl.idFromLocation();
    if (window.ILBookUrl?.isBookShell() && shellId && window.ILBookUrl.hasStaticPage(shellId)) {
      location.replace(window.ILBookUrl.href(shellId));
      return;
    }
    if (window.BOOKS_READY) {
      render();
      return;
    }
    // Keep the ready listener after a timeout so slow data can still enhance the page.
    const timeout = setTimeout(function () {
      const root = document.getElementById('bookPage');
      if (root) showCatalogNotice(root);
    }, 15000);
    document.addEventListener('books:ready', function () {
      clearTimeout(timeout);
      render();
    }, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

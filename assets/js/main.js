// ============ Progressive web app bootstrap ============
(function initializeProgressiveWebApp() {
  const root = window.SITE_ROOT || '';
  if (!document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = root + 'manifest.webmanifest';
    document.head.appendChild(manifestLink);
  }
  if (!document.querySelector('meta[name="theme-color"]')) {
    const themeColor = document.createElement('meta');
    themeColor.name = 'theme-color';
    themeColor.content = '#184A43';
    document.head.appendChild(themeColor);
  }
  // Favicon — open book + crescent (Islamic library)
  if (!document.querySelector('link[rel="icon"]')) {
    var iconSvg = document.createElement('link');
    iconSvg.rel = 'icon';
    iconSvg.type = 'image/svg+xml';
    iconSvg.href = root + 'assets/icons/app-icon.svg';
    document.head.appendChild(iconSvg);
    var iconApple = document.createElement('link');
    iconApple.rel = 'apple-touch-icon';
    iconApple.href = root + 'assets/icons/app-icon.svg';
    document.head.appendChild(iconApple);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js', { updateViaCache: 'none' }).catch(function () {});
    }, { once: true });
  }
})();

// ============ Dark mode toggle ============
(function () {
  const toggleBtn = document.createElement('button');
  toggleBtn.className = 'theme-toggle';
  toggleBtn.setAttribute('aria-label', 'تبديل الوضع الليلي');
  function applyTheme(dark) {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    toggleBtn.textContent = dark ? '☀️' : '🌙';
    toggleBtn.setAttribute('aria-label', dark ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي');
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', dark ? '#17211E' : '#184A43');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
  }
  var saved = '';
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved ? saved === 'dark' : prefersDark);
  toggleBtn.addEventListener('click', function () {
    applyTheme(document.documentElement.getAttribute('data-theme') !== 'dark');
  });
  function injectToggle() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var menuBtn = nav.querySelector('.menu-btn');
    if (menuBtn) nav.insertBefore(toggleBtn, menuBtn);
    else nav.appendChild(toggleBtn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectToggle);
  else injectToggle();
})();

// ============ Main init ============
document.addEventListener('DOMContentLoaded', function () {
  var siteHeader = document.querySelector('body > header');
  // Fixed navigation is independent of page-specific overflow and sticky containers.
  if (siteHeader && siteHeader.querySelector('.nav')) {
    var navSpacer = document.createElement('div');
    navSpacer.setAttribute('aria-hidden', 'true');
    siteHeader.insertAdjacentElement('afterend', navSpacer);
    siteHeader.style.position = 'fixed';
    siteHeader.style.top = '0';
    siteHeader.style.left = '0';
    siteHeader.style.right = '0';
    function reserveNavigationSpace() {
      var height = siteHeader.getBoundingClientRect().height;
      navSpacer.style.height = height + 'px';
      document.documentElement.style.scrollPaddingTop = (height + 16) + 'px';
    }
    reserveNavigationSpace();
    if ('ResizeObserver' in window) {
      new ResizeObserver(reserveNavigationSpace).observe(siteHeader);
    } else {
      window.addEventListener('resize', reserveNavigationSpace);
      siteHeader.addEventListener('transitionend', reserveNavigationSpace);
      siteHeader.addEventListener('click', function () { window.requestAnimationFrame(reserveNavigationSpace); });
    }
  }
  var headerTicking = false;
  function updateHeaderSize() {
    if (siteHeader) siteHeader.classList.toggle('nav-compact', window.scrollY > 24);
    headerTicking = false;
  }
  if (siteHeader) {
    updateHeaderSize();
    window.addEventListener('scroll', function () {
      if (headerTicking) return;
      headerTicking = true;
      window.requestAnimationFrame(updateHeaderSize);
    }, { passive: true });
  }

  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  function closeMobileMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.remove('open');
    menuBtn.textContent = '☰';
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'افتح القائمة');
    mobileMenu.setAttribute('aria-hidden', 'true');
  }
  if (menuBtn && mobileMenu) {
    menuBtn.setAttribute('aria-controls', mobileMenu.id);
    menuBtn.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
    menuBtn.addEventListener('click', function () {
      mobileMenu.classList.toggle('open');
      var isOpen = mobileMenu.classList.contains('open');
      menuBtn.textContent = isOpen ? '✕' : '☰';
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute('aria-label', isOpen ? 'أغلق القائمة' : 'افتح القائمة');
      mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    });
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });
  }

  document.querySelectorAll('.nav-drop').forEach(function (drop) {
    var trigger = drop.querySelector(':scope > a');
    if (!trigger) return;
    trigger.addEventListener('click', function (e) {
      if (window.innerWidth <= 900) return;
      if (!drop.classList.contains('open')) {
        e.preventDefault();
        document.querySelectorAll('.nav-drop.open').forEach(function (d) {
          if (d !== drop) d.classList.remove('open');
        });
        drop.classList.add('open');
      }
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-drop')) {
      document.querySelectorAll('.nav-drop.open').forEach(function (d) { d.classList.remove('open'); });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.nav-drop.open').forEach(function (d) { d.classList.remove('open'); });
      var restoreMenuFocus = mobileMenu && mobileMenu.classList.contains('open') &&
        mobileMenu.contains(document.activeElement);
      closeMobileMenu();
      if (restoreMenuFocus && menuBtn) menuBtn.focus();
    }
  });

  var ROOT = window.SITE_ROOT || '';
  var searchCatalogPromise = null;

  function ensureSearchCatalog() {
    if (Array.isArray(window.SEARCH_CATALOG)) return Promise.resolve(window.SEARCH_CATALOG);
    if (searchCatalogPromise) return searchCatalogPromise;
    searchCatalogPromise = new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = ROOT + 'assets/js/search-catalog.js';
      script.onload = function () { resolve(window.SEARCH_CATALOG || []); };
      script.onerror = function () { resolve([]); };
      document.body.appendChild(script);
    });
    return searchCatalogPromise;
  }

  function searchableItems() {
    var seen = new Set();
    return (window.SITE_INDEX || []).concat(window.SEARCH_CATALOG || []).filter(function (item) {
      var key = String(item.url || '') + '\n' + String(item.title || '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function normalizeSearchText(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ـ/g, '')
      .toLocaleLowerCase('ar')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function scoreSearchValue(value, query, weights) {
    var normalized = normalizeSearchText(value);
    if (!normalized) return 0;
    if (normalized === query) return weights.exact;
    if (normalized.startsWith(query)) return weights.starts;
    if (normalized.includes(query)) return weights.includes;
    var queryTokens = query.split(' ').filter(Boolean);
    var valueTokens = normalized.split(' ');
    var matchedTokens = queryTokens.filter(function (token) {
      return valueTokens.some(function (valueToken) {
        return valueToken === token || valueToken.startsWith(token);
      });
    }).length;
    return matchedTokens === queryTokens.length ? weights.tokens : 0;
  }

  // The generated catalog puts the bare title in the first tag; the visible
  // title also contains the author. Match either form for actual book pages.
  function isExactBookMatch(item, query) {
    return /^kitab\/[^/?#]+\.html$/.test(item.url || '') &&
      (normalizeSearchText(item.title) === query ||
        normalizeSearchText((item.tags || [])[0]) === query);
  }

  function scoreSearchItem(item, query) {
    var score = scoreSearchValue(item.title, query, { exact: 120, starts: 90, includes: 70, tokens: 50 });
    (item.tags || []).forEach(function (tag) {
      score = Math.max(score, scoreSearchValue(tag, query, { exact: 55, starts: 40, includes: 30, tokens: 20 }));
    });
    score += scoreSearchValue(item.type, query, { exact: 16, starts: 12, includes: 8, tokens: 6 });
    return score;
  }

  function findBestTopic(rawQuery) {
    var query = normalizeSearchText(rawQuery);
    if (!query) return null;
    var ranked = (window.TOPIC_INDEX || []).map(function (topic) {
      var score = scoreSearchValue(topic.title, query, { exact: 120, starts: 90, includes: 70, tokens: 50 });
      (topic.keywords || []).forEach(function (keyword) {
        score = Math.max(score, scoreSearchValue(keyword, query, { exact: 60, starts: 45, includes: 30, tokens: 20 }));
      });
      return { topic: topic, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    return ranked[0] && ranked[0].score > 0 ? ranked[0].topic : null;
  }

  function renderTopicCard(topic) {
    var booksHtml = topic.books.slice(0, 3).map(function (b) {
      return '<a href="' + b.url + '" target="_blank" rel="noopener noreferrer" style="display:block;padding:6px 0;font-size:12.5px;">⬇ ' + b.name + ' <span style="color:var(--muted)">— ' + b.author + '</span></a>';
    }).join('');
    return '<div style="padding:16px;border-bottom:2px solid var(--teal-soft)"><span class="sr-tag">📝 إجابة سريعة: ' + topic.title + '</span><p style="font-size:13px;color:var(--text);line-height:1.8;margin:8px 0 10px">' + topic.summary + '</p>' +
      (booksHtml ? '<div style="margin-bottom:8px"><strong style="font-size:12px">أفضل الكتب المتاحة:</strong>' + booksHtml + '</div>' : '') +
      '<a href="' + ROOT + topic.url + '" style="font-size:12.5px;font-weight:800;color:var(--teal)">عرض التفاصيل الكاملة ←</a></div>';
  }

  document.querySelectorAll('[data-search-input]').forEach(function (input, searchIndex) {
    if (!input.hasAttribute('aria-label')) input.setAttribute('aria-label', 'ابحث في المكتبة');
    input.setAttribute('autocomplete', 'off');
    var resultsBox = input.closest('.search-box').querySelector('.search-results');
    if (resultsBox) {
      var resultsId = 'search-results-' + searchIndex;
      resultsBox.id = resultsId;
      resultsBox.setAttribute('role', 'listbox');
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-controls', resultsId);
      input.setAttribute('aria-expanded', 'false');
    }
    var activeResultIndex = -1;

    function resultLinks() {
      return Array.from(resultsBox.querySelectorAll('a'));
    }

    function setResultsOpen(isOpen) {
      resultsBox.classList.toggle('show', isOpen);
      input.setAttribute('aria-expanded', String(isOpen));
      if (!isOpen) activeResultIndex = -1;
    }

    function focusResult(index) {
      var links = resultLinks();
      if (!links.length) return;
      activeResultIndex = (index + links.length) % links.length;
      links[activeResultIndex].focus();
    }

    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (!q) { setResultsOpen(false); resultsBox.innerHTML = ''; return; }
      var normalizedQuery = normalizeSearchText(q);
      if (!normalizedQuery) { setResultsOpen(false); resultsBox.innerHTML = ''; return; }
      var topic = findBestTopic(normalizedQuery);
      var matches = searchableItems().map(function (item, index) {
        return {
          item: item,
          index: index,
          exactBook: isExactBookMatch(item, normalizedQuery),
          score: scoreSearchItem(item, normalizedQuery)
        };
      }).filter(function (entry) { return entry.score > 0; })
        .sort(function (a, b) {
          return Number(b.exactBook) - Number(a.exactBook) || b.score - a.score || a.index - b.index;
        }).slice(0, 6);
      function renderMatch(entry) {
        var m = entry.item;
        return '<a href="' + ROOT + m.url + '"><span class="sr-tag">' + m.type + '</span>' + m.title + '</a>';
      }
      var html = matches.filter(function (entry) { return entry.exactBook; }).map(renderMatch).join('');
      if (topic) html += renderTopicCard(topic);
      html += matches.filter(function (entry) { return !entry.exactBook; }).map(renderMatch).join('');
      if (!html) html = '<div class="search-empty">لا توجد نتائج مطابقة</div>';
      resultsBox.innerHTML = html;
      resultLinks().forEach(function (link) { link.setAttribute('role', 'option'); });
      activeResultIndex = -1;
      setResultsOpen(true);
    });
    input.addEventListener('focus', function () {
      ensureSearchCatalog().then(function () {
        if (input.value.trim()) input.dispatchEvent(new Event('input'));
      });
    }, { once: true });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && resultsBox.classList.contains('show')) {
        e.preventDefault();
        focusResult(0);
      } else if (e.key === 'Escape') {
        setResultsOpen(false);
      }
    });
    resultsBox.addEventListener('keydown', function (e) {
      var links = resultLinks();
      if (!links.length) return;
      var currentIndex = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusResult(currentIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentIndex <= 0) {
          input.focus();
          activeResultIndex = -1;
        } else {
          focusResult(currentIndex - 1);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setResultsOpen(false);
        input.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (!input.closest('.search-box').contains(e.target)) setResultsOpen(false);
    });
  });

  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.closest('.faq-item');
      if (item.closest('.fatwa-cat')) {
        item.closest('.fatwa-cat').querySelectorAll('.faq-item.open').forEach(function (open) {
          if (open !== item) open.classList.remove('open');
        });
      }
      item.classList.toggle('open');
    });
  });
});

// ============ Accessibility ============
(function () {
  function init() {
    var main = document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'main-content';
      main.setAttribute('tabindex', '-1');
      var skipLink = document.createElement('a');
      skipLink.className = 'skip-link';
      skipLink.href = '#' + main.id;
      skipLink.textContent = 'تخطَّ إلى المحتوى';
      document.body.prepend(skipLink);
    }
    document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
      var rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
      rel.add('noopener'); rel.add('noreferrer');
      link.setAttribute('rel', Array.from(rel).join(' '));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

// ============ Load helpers by page ============
(function () {
  var path = (location.pathname || '').toLowerCase();
  var root = window.SITE_ROOT || '';
  function load(src) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[src="' + src + '"]')) { resolve(); return; }
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(); };
      document.body.appendChild(s);
    });
  }
  function updateFatwaCount() {
    if (!document.getElementById('fatwaContainer')) return;
    var n = Array.isArray(window.FATAWA_DATA) ? window.FATAWA_DATA.length : 0;
    if (!n) return;
    var h1 = document.querySelector('.hero h1');
    if (h1) h1.textContent = n + ' فتوى مصنفة ومنسوبة إلى مصادرها';
  }
  function loadFatwaChunks() {
    if (!document.getElementById('fatwaContainer')) return Promise.resolve({ groups: [], failed: false });
    return fetch(root + 'assets/data/fatawa/manifest.json', { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('manifest');
        return res.json();
      })
      .then(function (manifest) {
        var names = (manifest && manifest.chunks || []).filter(function (name) {
          return /^chunk-\d{3}\.json$/.test(name);
        });
        return Promise.all(names.map(function (name) {
          return fetch(root + 'assets/data/fatawa/' + name, { credentials: 'same-origin' }).then(function (res) {
            if (!res.ok) throw new Error(name);
            return res.json();
          });
        })).then(function (groups) {
          return { groups: groups, failed: false };
        });
      })
      .catch(function () { return { groups: [], failed: true }; });
  }
  function appendFatwaGroups(groups) {
    groups.forEach(function (items) {
      if (!Array.isArray(items)) return;
      var normalized = items.map(function (item) {
        if (!item || typeof item !== 'object') return item;
        var copy = Object.assign({}, item);
        if (copy.cat && !copy.category) copy.category = copy.cat;
        if (copy.category && !copy.cat) copy.cat = copy.category;
        return copy;
      });
      window.FATAWA_DATA = (window.FATAWA_DATA || []).concat(normalized);
    });
  }
  function run() {
    if (document.getElementById('fatwaContainer')) {
      var legacyOk = load(root + 'assets/js/fatawa-expand-old.js')
        .then(function () { return load(root + 'assets/js/fatawa-expand-old2.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old3.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old4.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old5.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old6.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old7.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old8.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old9.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old10.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old11.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old12.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old13.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old14.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-expand-old15.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra2.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra3.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra4.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra5.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra6.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra7.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-extra8.js'); })
        .then(function () { return true; }, function () { return false; });
      Promise.all([legacyOk, loadFatwaChunks()]).then(function (result) {
        appendFatwaGroups(result[1].groups);
        updateFatwaCount();
        if (window.ILFatawaPage) window.ILFatawaPage.refresh(result[0] && !result[1].failed);
      }).then(function () { return load(root + 'assets/js/favorites.js'); })
        .then(function () { return load(root + 'assets/js/fatawa-favorites.js'); })
        .catch(function () {});
    }
    if (path.indexOf('books-all') !== -1 || path.indexOf('book.html') !== -1 || path.indexOf('/kitab/') !== -1 || path.indexOf('books') !== -1) {
      load(root + 'assets/js/books-enhance.js').catch(function () {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

// ============ Global favorites nav ============
(function injectFavoritesNav() {
  function addLink(container) {
    if (!container) return;
    if (container.querySelector('a[href="favorites.html"], a[href$="/favorites.html"]')) return;
    var a = document.createElement('a');
    a.href = (window.SITE_ROOT || '') + 'favorites.html';
    a.textContent = 'المفضلة';
    container.appendChild(a);
  }
  function run() {
    addLink(document.querySelector('.nav-links'));
    addLink(document.getElementById('mobileMenu'));
    addLink(document.querySelector('.footer-links'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

/* ---------- Footer: site/policy links (about, privacy, contact, articles) ---------- */
(function injectFooterPolicyLinks() {
  var LINKS = [
    ['articles.html', 'المقالات'],
    ['about.html', 'عن الموقع'],
    ['privacy.html', 'سياسة الخصوصية'],
    ['contact.html', 'تواصل معنا']
  ];
  function run() {
    var container = document.querySelector('.footer-links');
    if (!container) return;
    var root = window.SITE_ROOT || '';
    LINKS.forEach(function (item) {
      var file = item[0];
      if (container.querySelector('a[href="' + file + '"], a[href$="/' + file + '"]')) return;
      var a = document.createElement('a');
      a.href = root + file;
      a.textContent = item[1];
      container.appendChild(a);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

/* فهرس المقالات: تحميل مجزّأ، بحث، تصفية، وتنقّل بين الصفحات. */
(function () {
  var statusEl = document.getElementById('articleCatalogStatus');
  var grid = document.getElementById('articleCatalogGrid');
  var pager = document.getElementById('articleCatalogPager');
  var form = document.getElementById('articleCatalogForm');
  var manifest = window.ARTICLE_INDEX_MANIFEST;
  if (!statusEl || !grid || !pager || !form) return;
  if (!manifest || !Array.isArray(manifest.chunks)) {
    statusEl.textContent = 'تعذّر تحميل فهرس المقالات.';
    return;
  }

  var queryInput = document.getElementById('articleQuery');
  var topicInput = document.getElementById('articleTopic');
  var catalog = document.getElementById('article-catalog');
  var labels = {};
  (manifest.categories || []).forEach(function (category) { labels[category.id] = category.label; });
  var icons = { quran: '📖', aqeedah: '💎', fiqh: '🕌', hadith: '📜', seerah: '🕋', adab: '🤲', family: '👪', terms: '📘' };
  var records = [];
  var state = readState();
  var userPaged = false;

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

  function readState() {
    var params = new URLSearchParams(window.location.search);
    var page = Number(params.get('page'));
    return {
      q: params.get('q') || '',
      topic: params.get('topic') || '',
      page: Number.isInteger(page) && page > 0 ? page : 1,
    };
  }

  function writeState() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.topic) params.set('topic', state.topic);
    if (state.page > 1) params.set('page', String(state.page));
    var query = params.toString();
    var hash = query ? '#article-catalog' : '';
    var next = window.location.pathname + (query ? '?' + query : '') + hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(null, '', next);
    }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = (window.SITE_ROOT || '') + src;
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error(src)); };
      document.body.appendChild(script);
    });
  }

  function showError() {
    statusEl.textContent = 'تعذّر تحميل جزء من فهرس المقالات.';
    grid.replaceChildren();
    pager.replaceChildren();
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'page-btn';
    retry.textContent = 'إعادة المحاولة';
    retry.addEventListener('click', loadAll);
    pager.appendChild(retry);
  }

  function loadAll() {
    statusEl.textContent = 'جارٍ تحميل فهرس المقالات…';
    pager.replaceChildren();
    window.ARTICLE_INDEX_PARTS = {};
    Promise.all(manifest.chunks.map(loadScript)).then(function () {
      records = [];
      manifest.chunks.forEach(function (src) {
        var id = src.split('/').pop().replace(/\.js$/, '');
        var part = window.ARTICLE_INDEX_PARTS[id];
        if (!Array.isArray(part)) throw new Error(id);
        part.forEach(function (row) {
          records.push({ slug: row[0], title: row[1], description: row[2], category: row[3], tags: row[4] || [] });
        });
      });
      if (queryInput) queryInput.value = state.q;
      if (topicInput) topicInput.value = labels[state.topic] ? state.topic : '';
      state.topic = topicInput ? topicInput.value : '';
      render();
    }).catch(showError);
  }

  function matches(record, query) {
    if (state.topic && record.category !== state.topic) return false;
    if (!query) return true;
    var haystack = normalizeSearchText([record.title, record.description].concat(record.tags).join(' '));
    return query.split(' ').every(function (token) { return haystack.indexOf(token) !== -1; });
  }

  function renderCard(record) {
    var link = document.createElement('a');
    link.className = 'cat-card';
    link.href = (window.SITE_ROOT || '') + 'articles/' + record.slug + '.html';
    var icon = document.createElement('div');
    icon.className = 'cat-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = icons[record.category] || '📄';
    var title = document.createElement('h3');
    title.textContent = record.title;
    var text = document.createElement('p');
    text.textContent = record.description;
    var meta = document.createElement('span');
    meta.className = 'count';
    meta.textContent = labels[record.category] || record.category;
    link.append(icon, title, text, meta);
    return link;
  }

  function addPageButton(label, page, options) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'page-btn' + (options.current ? ' active' : '');
    button.textContent = label;
    button.dataset.page = String(page);
    if (options.current) button.setAttribute('aria-current', 'page');
    if (options.disabled) button.disabled = true;
    pager.appendChild(button);
  }

  function renderPager(page, pages) {
    pager.replaceChildren();
    if (pages <= 1) return;
    addPageButton('السابق', page - 1, { disabled: page <= 1 });
    var start = Math.max(1, page - 2);
    var end = Math.min(pages, page + 2);
    if (start > 1) addPageButton('1', 1, { current: page === 1 });
    if (start > 2) {
      var gap = document.createElement('span');
      gap.className = 'page-info';
      gap.textContent = '…';
      pager.appendChild(gap);
    }
    for (var number = start; number <= end; number += 1) addPageButton(String(number), number, { current: number === page });
    if (end < pages - 1) {
      var tail = document.createElement('span');
      tail.className = 'page-info';
      tail.textContent = '…';
      pager.appendChild(tail);
    }
    if (end < pages) addPageButton(String(pages), pages, { current: page === pages });
    addPageButton('التالي', page + 1, { disabled: page >= pages });
  }

  function render() {
    var query = normalizeSearchText(state.q);
    var filtered = records.filter(function (record) { return matches(record, query); });
    var pageSize = manifest.pageSize || 12;
    var pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (state.page > pages) state.page = pages;
    if (state.page < 1) state.page = 1;
    var start = (state.page - 1) * pageSize;
    var slice = filtered.slice(start, start + pageSize);
    grid.replaceChildren.apply(grid, slice.map(renderCard));
    var from = filtered.length ? start + 1 : 0;
    var to = start + slice.length;
    var topic = state.topic ? ' في «' + (labels[state.topic] || '') + '»' : '';
    statusEl.textContent = filtered.length
      ? 'عرض ' + from + '–' + to + ' من ' + filtered.length + ' مقالًا' + topic
      : 'لا توجد مقالات مطابقة' + topic;
    renderPager(state.page, pages);
    writeState();
    if (userPaged && catalog) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      catalog.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      statusEl.setAttribute('tabindex', '-1');
      statusEl.focus();
    }
  }

  if (queryInput) {
    var timer = 0;
    queryInput.addEventListener('input', function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        state.q = queryInput.value.trim();
        state.page = 1;
        userPaged = false;
        render();
      }, 160);
    });
  }
  if (topicInput) {
    topicInput.addEventListener('change', function () {
      state.topic = topicInput.value;
      state.page = 1;
      userPaged = false;
      render();
    });
  }
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    state.q = queryInput ? queryInput.value.trim() : state.q;
    state.topic = topicInput ? topicInput.value : state.topic;
    state.page = 1;
    userPaged = false;
    render();
  });
  pager.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    userPaged = true;
    render();
  });
  window.addEventListener('popstate', function () {
    state = readState();
    if (queryInput) queryInput.value = state.q;
    if (topicInput) topicInput.value = labels[state.topic] ? state.topic : '';
    userPaged = false;
    render();
  });

  loadAll();
})();

(function () {
  var mount = document.getElementById('videoCatalogApp');
  var root = document.getElementById('video-catalog');
  if (!mount || !root) return;

  var PAGE_SIZE = 12;
  var ROOT = window.SITE_ROOT || '';
  var FIXED_SECTION = root.getAttribute('data-video-section') || '';
  var SECTION_PAGES = {
    tafsir: 'videos-tafsir.html',
    fiqh: 'videos-fiqh.html',
    seerah: 'videos-seerah.html',
    aqeedah: 'videos-aqeedah.html',
    hadith: 'videos-hadith.html',
    tazkiyah: 'videos-tazkiyah.html',
    tilawa: 'videos-tilawa.html',
  };

  function asset(file) {
    return ROOT + 'assets/js/' + file.replace(/^\//, '');
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error('تعذّر تحميل الفهرس')); };
      document.body.appendChild(script);
    });
  }

  function normalize(value) {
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

  function formatDuration(seconds) {
    var total = Number(seconds) || 0;
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var secs = total % 60;
    function pad(number) { return number < 10 ? '0' + number : String(number); }
    if (hours) return hours + ':' + pad(minutes) + ':' + pad(secs);
    return minutes + ':' + pad(secs);
  }

  function countText(count, noun) {
    return count.toLocaleString('en-US') + ' ' + noun;
  }

  function sectionName(manifest, id) {
    var match = (manifest.sections || []).find(function (section) { return section.id === id; });
    return match ? match.name : id;
  }

  function validVideo(row) {
    if (!Array.isArray(row) || row.length < 9) return null;
    var video = {
      id: String(row[0] || ''),
      title: String(row[1] || ''),
      sheikh: String(row[2] || ''),
      section: String(row[3] || ''),
      youtubeId: String(row[4] || ''),
      url: String(row[5] || ''),
      playlist: row[6] ? String(row[6]) : '',
      duration: row[7],
      verified: row[8] === true,
    };
    if (!/^v-[A-Za-z0-9_-]{11}$/.test(video.id)) return null;
    if (video.id !== 'v-' + video.youtubeId) return null;
    if (!/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(video.url)) return null;
    if (video.url.slice(-11) !== video.youtubeId) return null;
    if (!SECTION_PAGES[video.section]) return null;
    if (video.verified !== true || !video.title.trim() || !video.sheikh.trim()) return null;
    if (video.playlist && !/^[A-Za-z0-9_-]{8,80}$/.test(video.playlist)) video.playlist = '';
    return video;
  }

  function collectVideos() {
    var videos = [];
    var seen = new Set();
    (window.VIDEOS_PARTS || []).forEach(function (part) {
      (part.rows || []).forEach(function (row) {
        var video = validVideo(row);
        if (!video || seen.has(video.youtubeId)) return;
        seen.add(video.youtubeId);
        videos.push(video);
      });
    });
    videos.sort(function (a, b) {
      return a.title.localeCompare(b.title, 'ar');
    });
    window.VIDEOS_DATA = videos;
    return videos;
  }

  function readState() {
    var params = new URLSearchParams(window.location.search);
    var page = Number.parseInt(params.get('page') || '1', 10);
    return {
      q: (params.get('q') || '').slice(0, 80),
      sheikh: params.get('sheikh') || '',
      section: FIXED_SECTION || params.get('section') || '',
      page: Number.isFinite(page) && page > 0 ? page : 1,
      video: params.get('v') || '',
    };
  }

  function writeState(state) {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.sheikh) params.set('sheikh', state.sheikh);
    if (!FIXED_SECTION && state.section) params.set('section', state.section);
    if (state.page > 1) params.set('page', String(state.page));
    if (state.video) params.set('v', state.video);
    var query = params.toString();
    var next = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
    var current = window.location.pathname + window.location.search + window.location.hash;
    if (next !== current) window.history.replaceState(state, '', next);
  }

  function showMessage(text, actionLabel, onAction) {
    mount.replaceChildren();
    var box = document.createElement('div');
    box.className = 'video-catalog-message';
    box.setAttribute('role', 'status');
    var paragraph = document.createElement('p');
    paragraph.textContent = text;
    box.appendChild(paragraph);
    if (actionLabel) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'books-reset';
      button.textContent = actionLabel;
      button.addEventListener('click', onAction);
      box.appendChild(button);
    }
    mount.appendChild(box);
  }

  function updateCounts(manifest) {
    document.querySelectorAll('[data-video-count]').forEach(function (node) {
      var key = node.getAttribute('data-video-count');
      if (key === 'all') {
        node.textContent = countText(manifest.total || 0, 'درس');
        return;
      }
      var match = (manifest.sections || []).find(function (section) { return section.id === key; });
      if (match) node.textContent = countText(match.count, 'درس');
    });
  }

  function initialOf(sheikh) {
    var cleaned = String(sheikh || '').replace(/^(الشيخ|الدكتور|د\.)\s*/, '').replace(/^ال/, '');
    return cleaned.trim().charAt(0) || 'ع';
  }

  function playIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '28');
    svg.setAttribute('height', '28');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M8 5v14l11-7z');
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  function externalLink(href, label) {
    var link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
  }

  function renderCard(video, manifest, highlighted) {
    var article = document.createElement('article');
    article.className = 'video-card' + (highlighted ? ' is-linked' : '');
    article.id = video.id;
    article.setAttribute('data-youtube-id', video.youtubeId);

    var frame = document.createElement('div');
    frame.className = 'video-embed';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'video-facade';
    button.setAttribute('aria-label', 'تشغيل: ' + video.title);
    var image = document.createElement('img');
    image.src = 'https://i.ytimg.com/vi/' + video.youtubeId + '/hqdefault.jpg';
    image.alt = '';
    image.width = 480;
    image.height = 360;
    image.decoding = 'async';
    image.loading = 'lazy';
    var badge = document.createElement('span');
    badge.className = 'video-play';
    badge.appendChild(playIcon());
    button.append(image, badge);
    button.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + video.youtubeId + '?rel=0&autoplay=1';
      iframe.title = video.title;
      iframe.allowFullscreen = true;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.loading = 'lazy';
      frame.replaceChildren(iframe);
    });
    frame.appendChild(button);

    var meta = document.createElement('div');
    meta.className = 'video-meta';
    var sheikh = document.createElement('div');
    sheikh.className = 'sheikh';
    var avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = initialOf(video.sheikh);
    var name = document.createElement('strong');
    name.textContent = video.sheikh;
    sheikh.append(avatar, name);
    var title = document.createElement('h3');
    title.textContent = video.title;
    var details = document.createElement('p');
    details.textContent = formatDuration(video.duration) + ' — ' + sectionName(manifest, video.section);
    var links = document.createElement('p');
    links.className = 'video-links';
    links.appendChild(externalLink(video.url, 'فتح على يوتيوب'));
    if (video.playlist) {
      links.appendChild(document.createTextNode(' · '));
      links.appendChild(externalLink('https://www.youtube.com/playlist?list=' + video.playlist, 'قائمة التشغيل'));
    }
    meta.append(sheikh, title, details, links);
    article.append(frame, meta);
    return article;
  }

  function renderApp(videos, manifest) {
    var state = readState();
    if (!SECTION_PAGES[state.section]) state.section = FIXED_SECTION || '';
    var hash = window.location.hash.replace(/^#/, '');
    var hashed = videos.find(function (video) {
      return video.id === hash || video.youtubeId === hash;
    });
    if (hashed && (!FIXED_SECTION || hashed.section === FIXED_SECTION)) {
      state.video = hashed.youtubeId;
      state.q = '';
      state.sheikh = '';
      if (!FIXED_SECTION) state.section = hashed.section;
    }
    var sheikhs = [...new Set(videos.map(function (video) { return video.sheikh; }))]
      .sort(function (a, b) { return a.localeCompare(b, 'ar'); });
    if (state.sheikh && !sheikhs.includes(state.sheikh)) state.sheikh = '';

    mount.replaceChildren();
    var toolbar = document.createElement('div');
    toolbar.className = 'video-toolbar';

    var searchWrap = document.createElement('div');
    searchWrap.className = 'video-search';
    var search = document.createElement('input');
    search.type = 'search';
    search.value = state.q;
    search.placeholder = 'ابحث بعنوان الدرس أو اسم الشيخ';
    search.setAttribute('aria-label', 'ابحث بعنوان الدرس أو اسم الشيخ');
    search.autocomplete = 'off';
    searchWrap.appendChild(search);

    var sheikhSelect = document.createElement('select');
    sheikhSelect.setAttribute('aria-label', 'تصفية حسب الشيخ');
    var allSheikhs = document.createElement('option');
    allSheikhs.value = '';
    allSheikhs.textContent = 'كل المشايخ';
    sheikhSelect.appendChild(allSheikhs);
    sheikhs.forEach(function (name) {
      var option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      sheikhSelect.appendChild(option);
    });
    sheikhSelect.value = state.sheikh;

    var sectionSelect = null;
    if (!FIXED_SECTION) {
      sectionSelect = document.createElement('select');
      sectionSelect.setAttribute('aria-label', 'تصفية حسب القسم');
      var allSections = document.createElement('option');
      allSections.value = '';
      allSections.textContent = 'كل الأقسام';
      sectionSelect.appendChild(allSections);
      (manifest.sections || []).forEach(function (section) {
        if (!SECTION_PAGES[section.id]) return;
        var option = document.createElement('option');
        option.value = section.id;
        option.textContent = section.name + ' (' + section.count.toLocaleString('en-US') + ')';
        sectionSelect.appendChild(option);
      });
      sectionSelect.value = state.section;
    }

    var reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'books-reset';
    reset.textContent = 'مسح البحث والتصفية';
    reset.hidden = !(state.q || state.sheikh || (!FIXED_SECTION && state.section));

    toolbar.append(searchWrap, sheikhSelect);
    if (sectionSelect) toolbar.appendChild(sectionSelect);
    toolbar.appendChild(reset);

    var meta = document.createElement('p');
    meta.className = 'video-catalog-meta';
    meta.setAttribute('role', 'status');
    meta.setAttribute('aria-live', 'polite');
    var grid = document.createElement('div');
    grid.className = 'grid grid-2';
    grid.id = 'videoCatalogGrid';
    var pager = document.createElement('nav');
    pager.className = 'pagination';
    pager.setAttribute('aria-label', 'صفحات الدروس');
    mount.append(toolbar, meta, grid, pager);

    function filtered() {
      var query = normalize(state.q);
      return videos.filter(function (video) {
        if (FIXED_SECTION && video.section !== FIXED_SECTION) return false;
        if (state.section && video.section !== state.section) return false;
        if (state.sheikh && video.sheikh !== state.sheikh) return false;
        if (!query) return true;
        var haystack = normalize(video.title + ' ' + video.sheikh + ' ' + sectionName(manifest, video.section));
        return query.split(' ').every(function (token) { return haystack.includes(token); });
      });
    }

    function render(focusFirst) {
      var list = filtered();
      var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      if (state.page > pages) state.page = pages;
      if (state.video) {
        var index = list.findIndex(function (video) { return video.youtubeId === state.video; });
        if (index >= 0) state.page = Math.floor(index / PAGE_SIZE) + 1;
      }
      writeState(state);
      reset.hidden = !(state.q || state.sheikh || (!FIXED_SECTION && state.section));
      var start = (state.page - 1) * PAGE_SIZE;
      var pageItems = list.slice(start, start + PAGE_SIZE);
      meta.textContent = list.length
        ? countText(list.length, 'درس') + ' — الصفحة ' + state.page + ' من ' + pages
        : 'لا توجد دروس مطابقة.';
      grid.replaceChildren();
      if (!list.length) {
        var empty = document.createElement('p');
        empty.className = 'video-catalog-message';
        empty.textContent = 'لا توجد دروس مطابقة. جرّب كلمات أقصر أو أزل التصفية.';
        grid.appendChild(empty);
      }
      pageItems.forEach(function (video) {
        grid.appendChild(renderCard(video, manifest, video.youtubeId === state.video));
      });
      pager.replaceChildren();
      pager.hidden = pages < 2;
      if (pages > 1) {
        pager.appendChild(pageButton('السابق', state.page - 1, state.page === 1));
        var windowStart = Math.max(1, state.page - 2);
        var windowEnd = Math.min(pages, windowStart + 4);
        windowStart = Math.max(1, windowEnd - 4);
        for (var number = windowStart; number <= windowEnd; number += 1) {
          pager.appendChild(pageButton(String(number), number, false, number === state.page));
        }
        pager.appendChild(pageButton('التالي', state.page + 1, state.page === pages));
      }
      if (focusFirst) {
        var first = grid.querySelector('button, a');
        if (first) first.focus();
      }
      if (state.video) {
        var linked = document.getElementById('v-' + state.video);
        if (linked) linked.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        state.video = '';
      }
    }

    function pageButton(label, page, disabled, active) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-btn' + (active ? ' active' : '');
      button.textContent = label;
      button.disabled = disabled;
      if (active) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', function () {
        state.page = page;
        state.video = '';
        render(true);
      });
      return button;
    }

    var timer = 0;
    search.addEventListener('input', function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        state.q = search.value.slice(0, 80);
        state.page = 1;
        state.video = '';
        render(false);
      }, 150);
    });
    sheikhSelect.addEventListener('change', function () {
      state.sheikh = sheikhSelect.value;
      state.page = 1;
      state.video = '';
      render(false);
    });
    if (sectionSelect) {
      sectionSelect.addEventListener('change', function () {
        state.section = sectionSelect.value;
        state.page = 1;
        state.video = '';
        render(false);
      });
    }
    reset.addEventListener('click', function () {
      state.q = '';
      state.sheikh = '';
      if (!FIXED_SECTION) state.section = '';
      state.page = 1;
      state.video = '';
      search.value = '';
      sheikhSelect.value = '';
      if (sectionSelect) sectionSelect.value = '';
      render(false);
      search.focus();
    });
    window.addEventListener('popstate', function () {
      var next = readState();
      state.q = next.q;
      state.sheikh = sheikhs.includes(next.sheikh) ? next.sheikh : '';
      state.section = FIXED_SECTION || (SECTION_PAGES[next.section] ? next.section : '');
      state.page = next.page;
      state.video = next.video;
      search.value = state.q;
      sheikhSelect.value = state.sheikh;
      if (sectionSelect) sectionSelect.value = state.section;
      render(false);
    });
    render(false);
  }

  var attempt = 0;

  function start() {
    attempt += 1;
    var suffix = attempt > 1 ? ('?retry=' + attempt) : '';
    showMessage('جارِ تحميل فهرس الدروس...');
    window.VIDEOS_PARTS = [];
    loadScript(asset('videos-manifest.js') + suffix).then(function () {
      var manifest = window.VIDEOS_MANIFEST;
      if (!manifest || !Array.isArray(manifest.chunks)) throw new Error('فهرس غير مكتمل');
      updateCounts(manifest);
      var chunks = manifest.chunks.filter(function (chunk) {
        return !FIXED_SECTION || chunk.section === FIXED_SECTION;
      });
      return Promise.all(chunks.map(function (chunk) {
        return loadScript(asset(chunk.file) + suffix);
      })).then(function () {
        return manifest;
      });
    }).then(function (manifest) {
      var videos = collectVideos();
      if (!videos.length) throw new Error('لا توجد دروس في الفهرس');
      renderApp(videos, manifest);
    }).catch(function () {
      showMessage('تعذّر تحميل فهرس الدروس. تبقى الدروس المختارة في الصفحة متاحة.', 'إعادة المحاولة', start);
    });
  }

  start();
})();

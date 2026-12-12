/* Bootstrap: load the same-origin base book snapshot, then apply local additions and corrections.
   Sets window.BOOKS_READY and dispatches a "books:ready" event on document
   once the catalog needed by this page is available.
   BOOKS_LOAD_MODE:
     (default) base + corrections only — static kitab pages
     "meta"    compact manifest counts only — curated category pages
     "catalog" base + corrections + every verified chunk — indexes and counts
     "book"    base + corrections + the one chunk that contains ?book= — detail pages */
(function () {
  var STATIC_BOOK_MAX = 213;

  function done(ok) {
    window.BOOKS_READY = true;
    window.BOOKS_LOAD_OK = !!ok;
    try {
      document.dispatchEvent(new CustomEvent('books:ready', { detail: { ok: !!ok, chunks: window.BOOKS_CHUNKS_OK !== false } }));
    } catch (err) {
      var ev = document.createEvent('Event');
      ev.initEvent('books:ready', true, true);
      document.dispatchEvent(ev);
    }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src;
      el.onload = function () { resolve(); };
      el.onerror = function () { reject(new Error(src)); };
      document.head.appendChild(el);
    });
  }

  function isStaticBookId(id) {
    var raw = String(id == null ? '' : id).trim();
    if (!/^[1-9]\d*$/.test(raw)) return false;
    return Number(raw) >= 1 && Number(raw) <= STATIC_BOOK_MAX;
  }

  function requestedBookId() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      return params.get('book') || params.get('id');
    } catch (e) {
      return null;
    }
  }

  function mergeRows(rows) {
    if (!Array.isArray(rows)) throw new Error('missing book chunk');
    var books = window.ALL_BOOKS || [];
    var seen = Object.create(null);
    books.forEach(function (book) { seen[String(book.id)] = true; });
    rows.forEach(function (book) {
      if (seen[String(book.id)]) return;
      seen[String(book.id)] = true;
      books.push(book);
    });
    window.ALL_BOOKS = books;
  }

  function chunkFor(meta, id) {
    var n = Number(id);
    var chunks = meta && meta.chunks || [];
    for (var i = 0; i < chunks.length; i += 1) {
      if (n >= chunks[i].from && n <= chunks[i].to) return chunks[i];
    }
    return null;
  }

  var root = window.SITE_ROOT || '';
  var mode = window.BOOKS_LOAD_MODE || '';

  if (mode === 'meta') {
    loadScript(root + 'assets/js/books/manifest.js').then(function () {
      window.BOOKS_CHUNKS_OK = true;
      done(true);
    }).catch(function (err) {
      console.error(err);
      window.BOOKS_CHUNKS_OK = false;
      done(true);
    });
    return;
  }

  var base = document.createElement('script');
  base.src = root + 'assets/js/books-base.js';
  base.onload = function () {
    var extra = document.createElement('script');
    extra.src = root + 'assets/js/books-extra.js';
    extra.onload = function () {
      if (mode !== 'catalog' && mode !== 'book') {
        done(true);
        return;
      }
      loadScript(root + 'assets/js/books/manifest.js').then(function () {
        var meta = window.BOOKS_CATALOG_META || { chunks: [] };
        if (mode === 'book') {
          var id = requestedBookId();
          if (!id || isStaticBookId(id)) {
            window.BOOKS_CHUNKS_OK = true;
            done(true);
            return null;
          }
          var chunk = chunkFor(meta, id);
          if (!chunk) {
            window.BOOKS_CHUNKS_OK = true;
            done(true);
            return null;
          }
          return loadScript(root + chunk.file).then(function () {
            mergeRows(window.BOOKS_CHUNKS && window.BOOKS_CHUNKS[chunk.id]);
            window.BOOKS_CHUNKS_OK = true;
            done(true);
          });
        }
        return Promise.all((meta.chunks || []).map(function (chunk) {
          return loadScript(root + chunk.file);
        })).then(function () {
          (meta.chunks || []).forEach(function (chunk) {
            mergeRows(window.BOOKS_CHUNKS && window.BOOKS_CHUNKS[chunk.id]);
          });
          window.BOOKS_CHUNKS_OK = true;
          done(true);
        });
      }).catch(function (err) {
        console.error(err);
        window.BOOKS_CHUNKS_OK = false;
        done(true);
      });
    };
    extra.onerror = function () {
      console.error('Failed to load books-extra');
      window.ALL_BOOKS = [];
      done(false);
    };
    document.body.appendChild(extra);
  };
  base.onerror = function () {
    console.error('Failed to load books-data base');
    done(false);
  };
  document.head.appendChild(base);
})();

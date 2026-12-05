/* Bootstrap: load the same-origin base book snapshot, then apply local additions and corrections.
   Sets window.BOOKS_READY and dispatches a "books:ready" event on document
   once the full catalog (base + extras) is available, so pages that render
   from window.ALL_BOOKS (e.g. book.html) don't render before the data exists. */
(function () {
  function done(ok) {
    window.BOOKS_READY = true;
    window.BOOKS_LOAD_OK = !!ok;
    try {
      document.dispatchEvent(new CustomEvent('books:ready', { detail: { ok: !!ok } }));
    } catch (err) {
      var ev = document.createEvent('Event');
      ev.initEvent('books:ready', true, true);
      document.dispatchEvent(ev);
    }
  }
  var root = window.SITE_ROOT || '';
  var s = document.createElement('script');
  s.src = root + 'assets/js/books-base.js';
  s.onload = function () {
    var e = document.createElement('script');
    e.src = root + 'assets/js/books-extra.js';
    e.onload = function () { done(true); };
    e.onerror = function () {
      console.error('Failed to load books-extra');
      // Never expose the base snapshot without the source corrections.
      window.ALL_BOOKS = [];
      done(false);
    };
    document.body.appendChild(e);
  };
  s.onerror = function () {
    console.error('Failed to load books-data base');
    done(false);
  };
  document.head.appendChild(s);
})();

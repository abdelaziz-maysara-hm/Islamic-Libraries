/* Shared book detail URL helpers.
   Ids 1..STATIC_MAX_DEFAULT keep the indexed static page kitab/{id}.html.
   Later verified catalog books open on book.html?book={id}; that shell stays noindex
   so the site does not mint one thin HTML file per book. */
(function (root) {
  var STATIC_MAX_DEFAULT = 213;

  function staticMax() {
    var meta = root.BOOKS_CATALOG_META;
    var value = meta && Number(meta.staticMaxId);
    return Number.isInteger(value) && value > 0 ? value : STATIC_MAX_DEFAULT;
  }

  function hasStaticPage(id) {
    var raw = String(id == null ? '' : id).trim();
    if (!/^[1-9]\d*$/.test(raw)) return false;
    var n = Number(raw);
    return n >= 1 && n <= staticMax();
  }

  function idFromLocation(loc) {
    loc = loc || (typeof location !== 'undefined' ? location : {});
    var path = loc.pathname || '';
    var match = path.match(/(?:^|\/)kitab\/([^/]+)\.html$/);
    if (match) {
      try { return decodeURIComponent(match[1]); } catch (e) { return null; }
    }
    if (!isBookShell(loc)) return null;
    var params = new URLSearchParams(loc.search || '');
    return params.get('book') || params.get('id');
  }

  function href(id, siteRoot) {
    if (siteRoot == null) siteRoot = root.SITE_ROOT || '';
    var encoded = encodeURIComponent(String(id));
    if (hasStaticPage(id)) return siteRoot + 'kitab/' + encoded + '.html';
    return siteRoot + 'book.html?book=' + encoded;
  }

  function canonical(id) {
    var encoded = encodeURIComponent(String(id));
    if (hasStaticPage(id)) return 'https://islamiclibraries.com/kitab/' + encoded + '.html';
    return 'https://islamiclibraries.com/book.html?book=' + encoded;
  }

  function isBookShell(loc) {
    loc = loc || (typeof location !== 'undefined' ? location : {});
    return /(?:^|\/)book\.html$/.test(loc.pathname || '');
  }

  root.ILBookUrl = {
    idFromLocation: idFromLocation,
    href: href,
    canonical: canonical,
    isBookShell: isBookShell,
    hasStaticPage: hasStaticPage,
    staticMax: staticMax
  };
})(window);

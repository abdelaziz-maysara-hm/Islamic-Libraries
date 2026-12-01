/* Shared book detail URL helpers. Canonical path: kitab/{id}.html
   Legacy book.html?book={id} (and ?id=) remains valid and should redirect. */
(function (root) {
  function idFromLocation(loc) {
    loc = loc || (typeof location !== 'undefined' ? location : {});
    var search = loc.search || '';
    var params;
    try {
      params = new URLSearchParams(search);
    } catch (e) {
      params = { get: function () { return null; } };
    }
    var q = params.get('book') || params.get('id');
    if (q) return q;
    var path = loc.pathname || '';
    var match = path.match(/\/kitab\/([^/]+)\.html$/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  function href(id, siteRoot) {
    if (siteRoot == null) siteRoot = root.SITE_ROOT || '';
    return siteRoot + 'kitab/' + encodeURIComponent(String(id)) + '.html';
  }

  function canonical(id) {
    return 'https://islamiclibraries.com/kitab/' + encodeURIComponent(String(id)) + '.html';
  }

  function isBookShell(loc) {
    loc = loc || (typeof location !== 'undefined' ? location : {});
    return /(?:^|\/)book\.html$/.test(loc.pathname || '');
  }

  root.ILBookUrl = {
    idFromLocation: idFromLocation,
    href: href,
    canonical: canonical,
    isBookShell: isBookShell
  };
})(window);

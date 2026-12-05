/* Shared book detail URL helpers. Canonical path: kitab/{id}.html
   Legacy book.html?book={id} (and ?id=) remains valid and should redirect. */
(function (root) {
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

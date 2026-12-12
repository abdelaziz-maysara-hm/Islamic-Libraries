/* Live category count for the curated books-*.html landings.
   Reads the compact manifest (checked against the catalog length) and does not download every chunk. */
(function () {
  function show() {
    var el = document.getElementById('catalogLiveCount');
    if (!el) return;
    var cat = el.getAttribute('data-category');
    var counts = window.BOOKS_CATALOG_META && window.BOOKS_CATALOG_META.counts;
    if (!counts || !Object.prototype.hasOwnProperty.call(counts, cat)) return;
    var formatted = new Intl.NumberFormat('ar').format(counts[cat]);
    el.textContent = 'في الفهرس ' + formatted + ' كتاب ضمن هذا القسم. البحث والتنقل بين الصفحات من فهرس الكتب.';
  }
  if (window.BOOKS_READY) show();
  else document.addEventListener('books:ready', show, { once: true });
})();

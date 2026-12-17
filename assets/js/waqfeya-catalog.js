(function () {
  const panel = document.getElementById('waqfeya-catalog');
  if (!panel) return;
  const controls = document.getElementById('waqfeya-controls');
  const category = document.getElementById('waqfeya-category');
  const status = document.getElementById('waqfeya-status');
  const list = document.getElementById('waqfeya-results');
  const prev = document.getElementById('waqfeya-prev');
  const next = document.getElementById('waqfeya-next');
  const retry = document.getElementById('waqfeya-retry');
  const allowed = new Set(Array.from(category.options, o => o.value).filter(Boolean));
  const cache = new Map();
  const size = 24;
  let rows = [], page = 0, token = 0;

  function render(fromButton) {
    const start = page * size;
    const fragment = document.createDocumentFragment();
    for (const [title, author, path] of rows.slice(start, start + size)) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const name = document.createElement('span');
      link.href = 'https://waqfeya.net/books/' + encodeURIComponent(path);
      link.textContent = title;
      name.textContent = ' — ' + author;
      row.append(link, name);
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    prev.hidden = page === 0;
    next.hidden = start + size >= rows.length;
    status.textContent = rows.length ? 'عرض ' + (start + 1) + ' إلى ' + Math.min(start + size, rows.length) + ' من ' + rows.length + ' عنوانًا.' : '';
    if (fromButton) list.querySelector('a')?.focus();
  }

  async function load() {
    const key = category.value;
    const request = ++token;
    rows = [];
    page = 0;
    retry.hidden = true;
    render(false);
    if (!allowed.has(key)) return;
    status.textContent = 'جارٍ تحميل عناوين التصنيف…';
    try {
      if (!cache.has(key)) {
        const response = await fetch('assets/data/waqfeya/' + key + '.json');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (!Array.isArray(data) || !data.length || data.length > 800 || !data.every(row => Array.isArray(row) && row.length === 3 &&
          row.every(item => typeof item === 'string' && item.trim()) && /^[^/?#\\]+-[0-9a-f]{32}$/.test(row[2]))) throw new Error('Invalid catalog');
        cache.set(key, data);
      }
      if (request !== token) return;
      rows = cache.get(key);
      render(false);
    } catch (error) {
      if (request !== token) return;
      status.textContent = 'تعذّر تحميل عناوين التصنيف.';
      retry.hidden = false;
    }
  }

  category.addEventListener('change', load);
  retry.addEventListener('click', load);
  prev.addEventListener('click', () => { if (page > 0) { page--; render(true); } });
  next.addEventListener('click', () => { if ((page + 1) * size < rows.length) { page++; render(true); } });
  controls.hidden = false;
})();

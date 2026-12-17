import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const ignoredDirectories = new Set(['.git', 'node_modules', '.wrangler']);
const nonPageHtmlFiles = new Set(['_template.html', 'google13bfab5b748f9e58.html', 'googlec09262aa424a656e.html', 'quran-reciters.html',
  // noindex affiliate redirect stubs (not indexable pages; intentionally excluded from sitemap)
  'go/miprova.html', 'go/miprova/index.html']);

function collectFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) return [];
    const absolutePath = join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(absolutePath) : [absolutePath];
  });
}

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

// Source-only references are separate from the existing fatwa dataset and work without scripts.
const fatwaHtml = readFileSync(join(root, 'fatawa.html'), 'utf8');
const audioReferences = fatwaHtml.match(/<section\b[^>]+aria-labelledby="fatwa-external-audio-heading"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert(audioReferences, 'fatawa.html: missing external audio section');
assert(audioReferences.includes('روابط خارجية للاستماع على موقع المصدر'), 'fatawa.html: external audio links must be identified');
const expectedExternalAudio = ['2812585', '460202', '572865'];
const externalLinks = [...audioReferences.matchAll(/<a href="https:\/\/islamhouse\.com\/ar\/fatwa\/(\d+)" rel="external">[^<]+<\/a>/g)];
assert(externalLinks.map((match) => match[1]).join(',') === expectedExternalAudio.join(','), 'fatawa.html: unverified or missing external audio links');
assert(!/<(?:audio|video|iframe|script|embed|object)\b/i.test(audioReferences), 'fatawa.html: external audio section must not embed or fetch content');

function collectTypedNodes(node, type, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    node.forEach((item) => collectTypedNodes(item, type, found));
    return found;
  }
  if (node['@type'] === type || (Array.isArray(node['@type']) && node['@type'].includes(type))) {
    found.push(node);
  }
  Object.values(node).forEach((value) => collectTypedNodes(value, type, found));
  return found;
}

function assertBreadcrumbItemsNamed(data, label) {
  for (const list of collectTypedNodes(data, 'BreadcrumbList')) {
    const elements = Array.isArray(list.itemListElement) ? list.itemListElement : [];
    assert(elements.length > 0, `${label}: BreadcrumbList is missing itemListElement`);
    for (const element of elements) {
      const item = element?.item;
      const name = typeof item === 'object' && item ? item.name : element?.name;
      assert(typeof name === 'string' && name.trim(), `${label}: BreadcrumbList has an unnamed item`);
      assert(item && typeof item === 'object' && typeof item['@id'] === 'string' && item['@id'], `${label}: BreadcrumbList item must be an object with @id and name`);
    }
  }
}


function resolveInternalTarget(htmlFile, href) {
  const cleanHref = href.split('#')[0].split('?')[0];
  if (!cleanHref) return null;
  if (/^(?:[a-z]+:|\/\/)/i.test(cleanHref)) return null;

  let target = cleanHref.startsWith('/')
    ? join(root, cleanHref.slice(1))
    : resolve(dirname(htmlFile), cleanHref);

  if (target.endsWith('/') || (existsSync(target) && statSync(target).isDirectory())) {
    target = join(target, 'index.html');
  }

  return target;
}

const files = collectFiles(root);
const htmlFiles = files.filter((file) =>
  extname(file) === '.html' && !nonPageHtmlFiles.has(relative(root, file).replaceAll('\\', '/')),
);
const jsFiles = files.filter((file) => extname(file) === '.js');
const cssFiles = files.filter((file) => extname(file) === '.css');

execFileSync(process.execPath, [join(root, 'scripts', 'content-inventory.mjs')], { stdio: 'inherit' });

for (const jsFile of jsFiles) {
  execFileSync(process.execPath, ['--check', jsFile], { stdio: 'pipe' });
}
function assertBalancedCss(source, label) {
  let depth = 0;
  let quote = '';
  let inComment = false;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];
    if (inComment) {
      if (character === '*' && next === '/') { inComment = false; index += 1; }
      continue;
    }
    if (!quote && character === '/' && next === '*') { inComment = true; index += 1; continue; }
    if (quote) {
      if (character === '\\') { index += 1; continue; }
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") { quote = character; continue; }
    if (character === '{') depth += 1;
    if (character === '}') depth -= 1;
    assert(depth >= 0, `${label}: unexpected closing brace`);
  }
  assert(!quote, `${label}: unterminated string`);
  assert(!inComment, `${label}: unterminated comment`);
  assert(depth === 0, `${label}: unbalanced braces`);
}

for (const cssFile of cssFiles) {
  const source = readFileSync(cssFile, 'utf8');
  const label = relative(root, cssFile);
  assertBalancedCss(source, label);
  assert(!source.includes('<<<<<<<') && !source.includes('>>>>>>>'), `${label}: unresolved merge conflict`);
}

const brokenLinks = [];
const canonicalUrls = [];
for (const htmlFile of htmlFiles) {
  const source = readFileSync(htmlFile, 'utf8');
  const label = relative(root, htmlFile);

  assert(/<!doctype html>/i.test(source), `${label}: missing HTML doctype`);
  assert(/<html\b[^>]*\blang=["'][^"']+["']/i.test(source), `${label}: missing document language`);
  assert(/<title>\s*[^<]+\s*<\/title>/i.test(source), `${label}: missing title`);
  assert(/<meta\b[^>]*\bname=["']description["']/i.test(source), `${label}: missing meta description`);
  assert(/<link\b[^>]*\brel=["']canonical["']/i.test(source), `${label}: missing canonical URL`);
  assert(/<main(?:\s|>)/i.test(source), `${label}: missing main landmark`);
  assert(!source.includes('<<<<<<<') && !source.includes('>>>>>>>'), `${label}: unresolved merge conflict`);

  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
  assert(new Set(ids).size === ids.length, `${label}: duplicate HTML id`);

  for (const image of source.matchAll(/<img\b[^>]*>/gi)) {
    assert(/\balt=["'][^"']*["']/i.test(image[0]), `${label}: image is missing alt text`);
  }

  for (const link of source.matchAll(/<a\b[^>]*\btarget=["']_blank["'][^>]*>/gi)) {
    const rel = link[0].match(/\brel=["']([^"']+)["']/i)?.[1].split(/\s+/) || [];
    assert(rel.includes('noopener') && rel.includes('noreferrer'), `${label}: unsafe target=_blank link`);
  }
  const canonicalMatches = [...source.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi)];
  assert(canonicalMatches.length === 1, `${label}: expected exactly one canonical URL`);
  const canonicalUrl = canonicalMatches[0][1];
  assert(canonicalUrl.startsWith('https://islamiclibraries.com/'), `${label}: canonical URL uses an unexpected domain`);
  if (!/<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*\bnoindex\b/i.test(source)) {
    canonicalUrls.push(canonicalUrl);
  }

  const requiredSocialMetadata = [
    ['Open Graph type', /<meta\b[^>]*\bproperty=["']og:type["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Open Graph title', /<meta\b[^>]*\bproperty=["']og:title["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Open Graph description', /<meta\b[^>]*\bproperty=["']og:description["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Open Graph locale', /<meta\b[^>]*\bproperty=["']og:locale["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Twitter card', /<meta\b[^>]*\bname=["']twitter:card["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Twitter title', /<meta\b[^>]*\bname=["']twitter:title["'][^>]*\bcontent=["'][^"']+["']/i],
    ['Twitter description', /<meta\b[^>]*\bname=["']twitter:description["'][^>]*\bcontent=["'][^"']+["']/i],
  ];
  for (const [metadataName, pattern] of requiredSocialMetadata) {
    assert(pattern.test(source), `${label}: missing ${metadataName}`);
  }
  const ogUrl = source.match(/<meta\b[^>]*\bproperty=["']og:url["'][^>]*\bcontent=["']([^"']+)["']/i)?.[1];
  assert(ogUrl === canonicalUrl, `${label}: og:url must match the canonical URL`);

  const structuredDataBlocks = [...source.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert(structuredDataBlocks.length > 0, `${label}: missing JSON-LD structured data`);
  for (const block of structuredDataBlocks) {
    assert(!block[1].includes('yourdomain.com'), `${label}: structured data contains a placeholder domain`);
    let data;
    try {
      data = JSON.parse(block[1]);
    } catch (error) {
      fail(`${label}: invalid JSON-LD (${error.message})`);
    }
    assertBreadcrumbItemsNamed(data, label);
  }

  for (const match of source.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const href = match[1].trim();
    if (href.includes('${')) continue;
    const target = resolveInternalTarget(htmlFile, href);
    if (target && !existsSync(target)) brokenLinks.push(`${label} -> ${href}`);
  }
}

const manifestPath = join(root, 'manifest.webmanifest');
const serviceWorkerPath = join(root, 'sw.js');
assert(existsSync(manifestPath), 'manifest.webmanifest is missing');
assert(existsSync(serviceWorkerPath), 'sw.js is missing');

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
assert(manifest.name && manifest.short_name, 'Web app manifest requires name and short_name');
assert(manifest.start_url && manifest.scope, 'Web app manifest requires start_url and scope');
assert(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'Web app manifest requires an icon');
for (const icon of manifest.icons) {
  assert(icon.src && existsSync(resolve(root, icon.src)), `Manifest icon is missing: ${icon.src || '(empty)'}`);
}
assert(
  readFileSync(join(root, 'assets/js/main.js'), 'utf8').includes('navigator.serviceWorker.register'),
  'Shared application script does not register the service worker',
);
assert(existsSync(join(root, 'robots.txt')), 'robots.txt is missing');
assert(existsSync(join(root, 'sitemap.xml')), 'sitemap.xml is missing');
const sitemapSource = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemapSource.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert(new Set(sitemapUrls).size === sitemapUrls.length, 'sitemap.xml contains duplicate URLs');
const sitemapEntries = [...sitemapSource.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
assert(sitemapEntries.length === sitemapUrls.length, 'sitemap.xml url entry count does not match loc count');
for (const entry of sitemapEntries) {
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  const lastmod = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  assert(loc, 'sitemap.xml has a url entry without loc');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(lastmod || ''), `sitemap.xml is missing a real lastmod date for ${loc}`);
  assert(!/[?&]book=/.test(loc), `sitemap.xml still lists a query-string book URL: ${loc}`);
}
const staticSitemapCanonicals = canonicalUrls.filter((url) => url !== 'https://islamiclibraries.com/book.html');
for (const canonicalUrl of staticSitemapCanonicals) {
  assert(sitemapUrls.includes(canonicalUrl), `sitemap.xml is missing canonical URL: ${canonicalUrl}`);
}

const searchCatalogSource = readFileSync(join(root, 'assets', 'js', 'search-catalog.js'), 'utf8');
const searchCatalogJson = searchCatalogSource.match(/window\.SEARCH_CATALOG\s*=\s*(\[[\s\S]*\]);?\s*$/)?.[1];
assert(searchCatalogJson, 'Could not parse assets/js/search-catalog.js');
const searchCatalog = JSON.parse(searchCatalogJson);
const catalogBookIds = [];
for (const entry of searchCatalog) {
  const url = String(entry.url || '');
  const kitab = url.match(/(?:^|\/)kitab\/([^/?#]+)\.html$/);
  const legacy = url.match(/book\.html\?(?:book|id)=([^&#]+)$/);
  const id = kitab ? decodeURIComponent(kitab[1]) : (legacy ? decodeURIComponent(legacy[1]) : null);
  if (!id) continue;
  catalogBookIds.push(id);
  assert(kitab, `search catalog book URL must use kitab/{id}.html: ${url}`);
  const bookPage = join(root, 'kitab', `${id}.html`);
  assert(existsSync(bookPage), `missing static book page: kitab/${id}.html`);
  const bookCanonical = 'https://islamiclibraries.com/kitab/' + encodeURIComponent(id) + '.html';
  assert(sitemapUrls.includes(bookCanonical), `sitemap.xml is missing book URL: ${bookCanonical}`);
}
assert(catalogBookIds.length > 0, 'search catalog contains no book entries');
for (const sitemapUrl of sitemapUrls) {
  assert(staticSitemapCanonicals.includes(sitemapUrl), `sitemap.xml contains an unexpected URL: ${sitemapUrl}`);
}
assert(brokenLinks.length === 0, `Broken internal links:\n${brokenLinks.join('\n')}`);

execFileSync(process.execPath, [join(root, 'scripts', 'test-reciters.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(root, 'scripts', 'test-book-page.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(root, 'scripts', 'test-search.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(root, 'scripts', 'generate-book-pages.mjs'), '--check'], { stdio: 'inherit' });
execFileSync(process.execPath, [join(root, 'scripts', 'generate-sitemap.mjs'), '--check'], { stdio: 'inherit' });

console.log(`Validation passed: ${htmlFiles.length} HTML files, ${cssFiles.length} CSS files, ${jsFiles.length} JavaScript files, SEO, accessibility, security contracts, and all internal links.`);

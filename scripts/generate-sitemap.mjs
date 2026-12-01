import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outputPath = join(root, 'sitemap.xml');
const ignoredDirectories = new Set(['.git', 'node_modules', '.wrangler']);
const excludedPages = new Set([
  '_template.html',
  'book.html',
  'google13bfab5b748f9e58.html',
  'googlec09262aa424a656e.html',
  'quran-reciters.html',
  'go/miprova.html',
  'go/miprova/index.html',
]);

function collectFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) return [];
    const absolutePath = join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(absolutePath) : [absolutePath];
  });
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function todayInCairo() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function gitLastmod(file) {
  try {
    const status = execFileSync('git', ['status', '--porcelain', '--', file], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
    if (status) return todayInCairo();
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Untracked or history unavailable.
  }
  return todayInCairo();
}

const staticEntries = collectFiles(root)
  .filter((file) => extname(file) === '.html')
  .filter((file) => !excludedPages.has(relative(root, file).replaceAll('\\', '/')))
  .map((file) => {
    const source = readFileSync(file, 'utf8');
    if (/<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["'][^"']*noindex/i.test(source)) {
      return null;
    }
    const url = source.match(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["']/i)?.[1];
    if (!url) return null;
    return { url, lastmod: gitLastmod(file) };
  })
  .filter(Boolean);

const byUrl = new Map();
for (const entry of staticEntries) {
  const current = byUrl.get(entry.url);
  if (!current || entry.lastmod > current.lastmod) {
    byUrl.set(entry.url, entry);
  }
}

const urls = [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url, 'en'));
const output = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (entry) =>
      '  <url><loc>' +
      escapeXml(entry.url) +
      '</loc><lastmod>' +
      entry.lastmod +
      '</lastmod></url>',
  ),
  '</urlset>',
  '',
].join('\n');

if (process.argv.includes('--check')) {
  const current = existsSync(outputPath) ? readFileSync(outputPath, 'utf8') : '';
  if (current !== output) {
    console.error('sitemap.xml is out of date. Run: npm run generate:sitemap');
    process.exit(1);
  }
  console.log('Sitemap is current: ' + urls.length + ' URLs.');
} else {
  writeFileSync(outputPath, output, 'utf8');
  const bookCount = urls.filter((entry) => entry.url.includes('/kitab/')).length;
  console.log(
    'Generated sitemap: ' +
      urls.length +
      ' URLs (' +
      bookCount +
      ' book pages) with git lastmod dates.',
  );
}

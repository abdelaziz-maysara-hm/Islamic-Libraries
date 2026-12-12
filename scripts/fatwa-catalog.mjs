import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const naturalSort = new Intl.Collator('en', { numeric: true }).compare;

export function listFatwaJsFiles(jsRoot) {
  return readdirSync(jsRoot)
    .filter((file) => file === 'fatawa-data.js' || /^fatawa-(?:expand-old|extra)\d*\.js$/.test(file))
    .sort(naturalSort);
}

function runBrowserDataFiles(jsRoot, files) {
  const context = vm.createContext({ window: {}, console });
  for (const file of files) {
    const source = readFileSync(join(jsRoot, file), 'utf8');
    new vm.Script(source, { filename: file }).runInContext(context);
  }
  return context.window;
}

export function normalizeFatwaRecord(item) {
  if (!item || typeof item !== 'object') return item;
  const copy = { ...item };
  if (copy.cat && !copy.category) copy.category = copy.cat;
  if (copy.category && !copy.cat) copy.cat = copy.category;
  return copy;
}

export function loadChunkFatwas(root) {
  const manifestPath = join(root, 'assets', 'data', 'fatawa', 'manifest.json');
  if (!existsSync(manifestPath)) return [];
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const chunks = Array.isArray(manifest.chunks) ? manifest.chunks : [];
  const fatwas = [];
  for (const name of chunks) {
    if (!/^chunk-\d{3}\.json$/.test(name)) {
      throw new Error(`Unexpected fatwa chunk name: ${name}`);
    }
    const items = JSON.parse(readFileSync(join(root, 'assets', 'data', 'fatawa', name), 'utf8'));
    if (!Array.isArray(items)) throw new Error(`${name} is not a JSON array`);
    fatwas.push(...items.map(normalizeFatwaRecord));
  }
  return fatwas;
}

export function loadJsFatwas(root) {
  const jsRoot = join(root, 'assets', 'js');
  const window = runBrowserDataFiles(jsRoot, listFatwaJsFiles(jsRoot));
  return {
    fatwas: (window.FATAWA_DATA || []).map(normalizeFatwaRecord),
    categories: new Set((window.FATAWA_CATEGORIES || []).map((category) => category.id)),
    categoryList: window.FATAWA_CATEGORIES || [],
  };
}

export function loadFatwaCatalog(root) {
  const js = loadJsFatwas(root);
  return { ...js, fatwas: js.fatwas.concat(loadChunkFatwas(root)) };
}

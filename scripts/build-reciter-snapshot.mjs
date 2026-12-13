#!/usr/bin/env node
/* Build assets/data/reciters-snapshot.json from verified public audio.
   Network required. Not part of npm run validate.
   Usage: node scripts/build-reciter-snapshot.mjs [--list]
*/
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import https from 'node:https';
import vm from 'node:vm';

const root = dirname(import.meta.dirname);
const listOnly = process.argv.includes('--list');
const outPath = join(root, 'assets', 'data', 'reciters-snapshot.json');
const cachePath = '/tmp/reciter-audio-cache.json';
const identitySource = readFileSync(join(root, 'assets', 'js', 'reciter-identity.js'), 'utf8');
const identity = {};
vm.runInNewContext(identitySource, { window: identity, globalThis: identity });
const { reciterTokens, sameReciter } = identity;

function readerName(name) {
  return String(name || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s[-–—]\s.*$/, '')
    .replace(/رواية.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function narrationFrom(name) {
  const paren = String(name || '').match(/\(([^)]+)\)/);
  if (paren && paren[1].trim()) return paren[1].trim();
  const parts = String(name || '').split(/\s[-–—]\s/);
  if (parts.length > 1 && parts.slice(1).join(' — ').trim()) return parts.slice(1).join(' — ').trim();
  return 'تلاوة مرتلة';
}

function eligible(name) {
  if (!name || /مترجم|ترجمة|تراويح|غير مكتمل|نجليز|اردو|الردية|متنوعة|ستديو/.test(name)) return false;
  if (/ مع /.test(name)) return false;
  if (reciterTokens(name).length < 2) return false;
  if (/وال/.test(readerName(name))) return false;
  return true;
}

function legacyIdentity(name) {
  return String(name || '').split(' — ')[0].replace(/\([^)]*\)/g, '').normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
    .replace(/[\sـ\-]/g, '');
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { Accept: 'application/json', 'User-Agent': 'IslamicLibrariesReciterCheck/1.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, url);
        if (next.protocol !== 'https:') { reject(new Error('HTTP redirect from ' + url)); return; }
        resolve(fetchJson(next.href));
        return;
      }
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        if (res.statusCode !== 200) { reject(new Error(url + ' HTTP ' + res.statusCode)); return; }
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch (error) { reject(error); }
      });
    });
    req.setTimeout(30000, () => req.destroy(new Error('timeout ' + url)));
    req.on('error', reject);
  });
}

function parseCurated(source) {
  const start = source.indexOf('window.RECITERS = [');
  const end = source.indexOf('\n];', start);
  const body = source.slice(start, end);
  return body.split(/\n\s*\{/).slice(1).map((block) => ({
    id: String(block.match(/id:\s*(\d+)/)[1]),
    name: block.match(/name:\s*"([^"]+)"/)[1],
    photo: block.match(/photo:\s*"([^"]+)"/)?.[1] || '',
    flag: block.match(/flag:\s*"([^"]+)"/)?.[1] || '🎙️',
    category: block.match(/category:\s*"([^"]+)"/)?.[1] || 'unclassified',
    categoryLabel: block.match(/categoryLabel:\s*"([^"]+)"/)?.[1] || 'غير مصنف',
    mp3base: block.match(/mp3base:\s*"([^"]+)"/)?.[1] || ''
  }));
}

function curatedMetadata(name, curated) {
  const matches = curated.filter((entry) => sameReciter(entry.name, name));
  if (!matches.length || !matches.every((entry) => sameReciter(entry.name, matches[0].name))) return null;
  return matches.slice().sort((a, b) => {
    const score = (entry) => (entry.photo ? 2 : 0) + (entry.category && entry.category !== 'unclassified' ? 1 : 0);
    return score(b) - score(a);
  })[0];
}

function applyMetadata(entry, curated) {
  const meta = curatedMetadata(entry.readerName, curated);
  if (!meta) return entry;
  return Object.assign({}, entry, {
    photo: meta.photo || entry.photo || '',
    flag: meta.flag || entry.flag,
    category: meta.category || entry.category,
    categoryLabel: meta.categoryLabel || entry.categoryLabel
  });
}

function surahNumbers(list) {
  return Array.from(new Set(String(list || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 114)))
    .sort((a, b) => a - b);
}

function pad3(number) { return String(number).padStart(3, '0'); }

function mp3Url(base, surah) {
  const url = new URL(base);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.mp3quran.net') || url.search || url.hash) return '';
  return url.href.replace(/\/$/, '') + '/' + pad3(surah) + '.mp3';
}

let audioCache = {};
if (existsSync(cachePath)) {
  try { audioCache = JSON.parse(readFileSync(cachePath, 'utf8')); } catch { audioCache = {}; }
}

function saveCache() {
  writeFileSync(cachePath, JSON.stringify(audioCache));
}

function probeAudio(url, redirects = 0) {
  if (redirects === 0 && audioCache[url]) return Promise.resolve(audioCache[url]);
  return new Promise((resolve) => {
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      if (redirects === 0) audioCache[url] = result;
      resolve(result);
    };
    const req = https.request(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-15', 'User-Agent': 'IslamicLibrariesReciterCheck/1.0', Accept: 'audio/mpeg,*/*' },
      timeout: 20000
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 4) { done({ ok: false, status, error: 'redirects' }); return; }
        const next = new URL(res.headers.location, url);
        if (next.protocol !== 'https:') { done({ ok: false, status, error: 'http-redirect' }); return; }
        probeAudio(next.href, redirects + 1).then(done);
        return;
      }
      const chunks = [];
      const complete = () => {
        const buf = Buffer.concat(chunks).subarray(0, 16);
        const magic = buf.length >= 3 && (buf.subarray(0, 3).toString('latin1') === 'ID3' || (buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0));
        const range = String(res.headers['content-range'] || '');
        const rangedTotal = range.includes('/') ? Number(range.split('/').pop()) : 0;
        const bytes = rangedTotal > 0 ? rangedTotal : Number(res.headers['content-length'] || 0);
        const type = String(res.headers['content-type'] || '');
        const audioType = /audio|octet-stream/i.test(type);
        const ok = (status === 200 || status === 206) && magic && bytes >= 8000 && audioType;
        done({ ok, status, bytes, type, magic });
      };
      res.on('data', (chunk) => {
        chunks.push(chunk);
        if (Buffer.concat(chunks).length >= 16) {
          res.destroy();
          complete();
        }
      });
      res.on('end', complete);
      res.on('error', () => {});
    });
    req.on('timeout', () => { req.destroy(); done({ ok: false, error: 'timeout' }); });
    req.on('error', (error) => done({ ok: false, error: error.code || error.message }));
    req.end();
  });
}

async function mapPool(items, limit, task) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function uniquePeople(name, people) {
  const seen = new Set();
  const hits = [];
  people.forEach((person) => {
    if (seen.has(person.providerId) || !sameReciter(name, person.readerName)) return;
    seen.add(person.providerId);
    hits.push(person);
  });
  return hits;
}

const curated = parseCurated(readFileSync(join(root, 'assets', 'js', 'reciters-data.js'), 'utf8'));
const mp3Payload = await fetchJson('https://www.mp3quran.net/api/v3/reciters?language=ar');
const editionPayload = await fetchJson('https://api.alquran.cloud/v1/edition?format=audio');

const mp3Reciters = Array.isArray(mp3Payload.reciters) ? mp3Payload.reciters : [];
const recordings = [];
mp3Reciters.forEach((reader) => {
  if (!reader || !reader.id || typeof reader.name !== 'string' || !Array.isArray(reader.moshaf)) return;
  reader.moshaf.forEach((moshaf) => {
    let server;
    try { server = new URL(moshaf.server); } catch { return; }
    if (server.protocol !== 'https:' || !server.hostname.endsWith('.mp3quran.net') || server.search || server.hash) return;
    const surahs = surahNumbers(moshaf.surah_list);
    if (!surahs.length) return;
    const base = server.href.replace(/\/$/, '') + '/';
    const sampleSurah = surahs.includes(1) ? 1 : surahs[0];
    recordings.push({
      id: 'mp3-' + reader.id + '-' + moshaf.id,
      providerId: 'mp3quran:' + reader.id,
      source: 'mp3quran',
      mp3ReciterId: reader.id,
      mp3MoshafId: moshaf.id,
      readerName: readerName(reader.name),
      narration: String(moshaf.name || 'تلاوة'),
      name: readerName(reader.name) + ' — ' + String(moshaf.name || 'تلاوة'),
      surahs,
      mp3base: base,
      sampleUrl: mp3Url(base, sampleSurah),
      flag: '🎙️',
      category: 'unclassified',
      categoryLabel: 'غير مصنف'
    });
  });
});

const people = [];
const byProvider = new Map();
recordings.forEach((entry) => {
  if (!byProvider.has(entry.providerId)) {
    const person = { providerId: entry.providerId, readerName: entry.readerName, recordings: [] };
    byProvider.set(entry.providerId, person);
    people.push(person);
  }
  byProvider.get(entry.providerId).recordings.push(entry);
});

const internalPairs = [];
for (let i = 0; i < people.length; i += 1) {
  for (let j = i + 1; j < people.length; j += 1) {
    if (sameReciter(people[i].readerName, people[j].readerName)) {
      internalPairs.push([people[i].readerName, people[j].readerName]);
    }
  }
}

const editions = (editionPayload.data || []).filter((edition) => edition.language === 'ar' && edition.type === 'surahbysurah' && eligible(edition.name));
const newcomers = [];
const matched = [];
const ambiguous = [];
editions.forEach((edition) => {
  const hits = uniquePeople(edition.name, people);
  if (hits.length === 1) matched.push([edition.identifier, edition.name, hits[0].readerName]);
  else if (hits.length > 1) ambiguous.push([edition.identifier, edition.name, hits.map((hit) => hit.readerName).join(' | ')]);
  else newcomers.push(edition);
});

const groups = [];
newcomers.forEach((edition) => {
  const hits = groups.filter((group) => sameReciter(edition.name, group.readerName));
  if (hits.length === 1) {
    hits[0].editions.push(edition);
    const name = readerName(edition.name);
    if (name.length > hits[0].readerName.length) hits[0].readerName = name;
    return;
  }
  groups.push({
    providerId: 'in:' + edition.identifier,
    readerName: readerName(edition.name),
    editions: [edition]
  });
});

function legacyDistinct() {
  const catalog = [];
  const seen = new Set();
  mp3Reciters.forEach((reader) => {
    (reader.moshaf || []).forEach((moshaf) => {
      let server;
      try { server = new URL(moshaf.server); } catch { return; }
      if (server.protocol !== 'https:' || !server.hostname.endsWith('.mp3quran.net')) return;
      const base = server.href.replace(/\/$/, '') + '/';
      if (seen.has(base)) return;
      seen.add(base);
      catalog.push({
        id: 'mp3-' + reader.id + '-' + moshaf.id,
        providerId: String(reader.id),
        readerName: reader.name,
        mp3base: base
      });
    });
  });
  curated.forEach((reader) => {
    if (catalog.some((entry) => String(entry.id) === String(reader.id))) return;
    const existing = catalog.find((entry) => legacyIdentity(entry.readerName) === legacyIdentity(reader.name) || entry.mp3base === reader.mp3base);
    catalog.push({
      id: reader.id,
      providerId: existing ? existing.providerId : 'curated-' + legacyIdentity(reader.name),
      readerName: reader.name,
      mp3base: reader.mp3base
    });
  });
  return {
    recordings: catalog.length,
    distinct: new Set(catalog.map((entry) => entry.providerId)).size,
    curatedOnly: catalog.filter((entry) => String(entry.providerId).startsWith('curated-')).length
  };
}

const before = legacyDistinct();
const curatedIdentities = new Set(curated.map((entry) => legacyIdentity(entry.name)));
console.log(JSON.stringify({
  mp3Reciters: mp3Reciters.length,
  mp3Recordings: recordings.length,
  curatedEntries: curated.length,
  curatedLegacyIdentities: curatedIdentities.size,
  liveDistinctBefore: before.distinct,
  liveRecordingsBefore: before.recordings,
  curatedUnmatchedByLegacyName: before.curatedOnly,
  internalSameNamePairs: internalPairs,
  inEligible: editions.length,
  inMatched: matched.length,
  inAmbiguous: ambiguous,
  inNewGroups: groups.length,
  projectedDistinct: people.length + groups.length
}, null, 2));
console.log('\nNEW GROUPS');
groups.forEach((group) => console.log('-', group.readerName, group.editions.map((edition) => edition.identifier).join(', ')));
if (ambiguous.length) {
  console.log('\nAMBIGUOUS');
  ambiguous.forEach((row) => console.log(row.join(' || ')));
}

if (listOnly) process.exit(0);

console.log('\nVerifying audio...');
let checked = 0;
const recordingResults = await mapPool(recordings, 8, async (entry) => {
  const result = await probeAudio(entry.sampleUrl);
  checked += 1;
  if (checked % 40 === 0) {
    saveCache();
    console.log('  mp3', checked + '/' + recordings.length);
  }
  return result;
});
saveCache();

const keptRecordings = [];
const failedRecordings = [];
recordings.forEach((entry, index) => {
  const result = recordingResults[index];
  if (result && result.ok) keptRecordings.push(entry);
  else failedRecordings.push({ name: entry.name, url: entry.sampleUrl, result });
});

const keptPeople = new Map();
keptRecordings.forEach((entry) => {
  if (!keptPeople.has(entry.providerId)) keptPeople.set(entry.providerId, []);
  keptPeople.get(entry.providerId).push(entry);
});

console.log('Verifying supplemental surah 1 and 114...');
const groupResults = await mapPool(groups, 6, async (group) => {
  const keptEditions = [];
  const failures = [];
  for (const edition of group.editions) {
    const first = 'https://cdn.islamic.network/quran/audio-surah/128/' + edition.identifier + '/1.mp3';
    const last = 'https://cdn.islamic.network/quran/audio-surah/128/' + edition.identifier + '/114.mp3';
    const [a, b] = await Promise.all([probeAudio(first), probeAudio(last)]);
    if (a.ok && b.ok) keptEditions.push(edition);
    else failures.push({ identifier: edition.identifier, name: edition.name, first: a, last: b });
  }
  saveCache();
  return { keptEditions, failures };
});

const supplemental = [];
const supplementalFailures = [];
groupResults.forEach((result, index) => {
  const group = groups[index];
  supplementalFailures.push(...result.failures);
  if (!result.keptEditions.length) return;
  const providerId = 'in:' + result.keptEditions.map((edition) => edition.identifier).sort().join('+');
  result.keptEditions.forEach((edition) => {
    const name = readerName(group.readerName);
    const narration = narrationFrom(edition.name);
    supplemental.push({
      id: 'in-' + edition.identifier,
      providerId,
      source: 'islamic-network',
      edition: edition.identifier,
      readerName: name,
      narration,
      name: name + ' — ' + narration,
      flag: '🎙️',
      category: 'unclassified',
      categoryLabel: 'غير مصنف'
    });
  });
});

const QA_EXTRAS = [
  { qaPath: 'dr.shawqy_7amed/murattal/', readerName: 'شوقي حامد', narration: 'مرتل', providerId: 'qa:shawqy-hamed' },
  { qaPath: 'dr.shawqy_7amed/mujawwad/', readerName: 'شوقي حامد', narration: 'مجود', providerId: 'qa:shawqy-hamed' },
  { qaPath: 'abdulrazaq_bin_abtan_al_dulaimi/', readerName: 'عبد الرزاق بن عبطان الدليمي', narration: 'مجود', providerId: 'qa:abdulrazaq-dulaimi' },
  { qaPath: 'asim_abdulaleem/', readerName: 'عاصم عبد العليم', narration: 'تلاوة مرتلة', providerId: 'qa:asim-abdul-aleem' },
  { qaPath: 'alijon_qari/mp3/', readerName: 'عليجان قوري حمدان', narration: 'تلاوة مرتلة', providerId: 'qa:alijon-qari' },
  { qaPath: 'farman_shawani/mp3/', readerName: 'فرمان شواني', narration: 'تلاوة مرتلة', providerId: 'qa:farman-shawani' },
  { qaPath: 'ahmad_tahoun/mp3/', readerName: 'أحمد عبد الحميد طاحون', narration: 'تلاوة مرتلة', providerId: 'qa:ahmad-tahoun' }
];

console.log('Verifying QuranicAudio additions...');
const qaResults = await mapPool(QA_EXTRAS, 4, async (extra) => {
  const first = 'https://download.quranicaudio.com/quran/' + extra.qaPath + '001.mp3';
  const last = 'https://download.quranicaudio.com/quran/' + extra.qaPath + '114.mp3';
  const [a, b] = await Promise.all([probeAudio(first), probeAudio(last)]);
  return { extra, ok: a.ok && b.ok, first: a, last: b };
});
saveCache();
const catalogNames = Array.from(keptPeople.values()).map((person) => person[0].readerName)
  .concat(supplemental.map((entry) => entry.readerName));
qaResults.forEach((result) => {
  if (!result.ok) {
    supplementalFailures.push({ identifier: result.extra.qaPath, name: result.extra.readerName, first: result.first, last: result.last });
    return;
  }
  if (catalogNames.some((name) => sameReciter(name, result.extra.readerName))) return;
  supplemental.push({
    id: 'qa-' + result.extra.qaPath.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    providerId: result.extra.providerId,
    source: 'quranicaudio',
    qaPath: result.extra.qaPath,
    readerName: result.extra.readerName,
    narration: result.extra.narration,
    name: result.extra.readerName + ' — ' + result.extra.narration,
    flag: '🎙️',
    category: 'unclassified',
    categoryLabel: 'غير مصنف'
  });
});

const survivingPeople = Array.from(keptPeople.values());
const usedIds = new Set();
survivingPeople.forEach((personRecordings) => {
  const name = personRecordings[0].readerName;
  const matches = curated.filter((entry) => sameReciter(entry.name, name));
  if (!matches.length || !matches.every((entry) => sameReciter(entry.name, matches[0].name))) return;
  matches.forEach((entry, index) => {
    if (!personRecordings[index] || usedIds.has(entry.id)) return;
    personRecordings[index].id = entry.id;
    usedIds.add(entry.id);
  });
});

let entries = survivingPeople.flat().concat(supplemental).map((entry) => {
  const next = applyMetadata(entry, curated);
  if (Array.isArray(next.surahs) && next.surahs.length === 114) delete next.surahs;
  delete next.sampleUrl;
  return next;
});
entries.sort((a, b) => a.readerName.localeCompare(b.readerName, 'ar') || a.name.localeCompare(b.name, 'ar'));

const distinct = new Set(entries.map((entry) => entry.providerId)).size;
const sourceCounts = entries.reduce((counts, entry) => {
  counts[entry.source] = (counts[entry.source] || 0) + 1;
  return counts;
}, {});
const distinctBySource = {};
entries.forEach((entry) => {
  distinctBySource[entry.source] = distinctBySource[entry.source] || new Set();
  distinctBySource[entry.source].add(entry.providerId);
});

const snapshot = {
  version: 1,
  verifiedOn: '2026-12-12',
  distinctReciters: distinct,
  recordings: entries.length,
  sources: Object.fromEntries(Object.entries(distinctBySource).map(([source, ids]) => [source, ids.size])),
  recordingCounts: sourceCounts,
  entries
};

console.log(JSON.stringify({
  distinct,
  recordings: entries.length,
  sources: snapshot.sources,
  failedMp3: failedRecordings.length,
  failedSupplemental: supplementalFailures.length,
  missingCuratedIds: curated.filter((entry) => !entries.some((item) => item.id === entry.id)).map((entry) => entry.id + ' ' + entry.name)
}, null, 2));
if (failedRecordings.length) {
  console.log('FAILED MP3 sample');
  failedRecordings.slice(0, 30).forEach((failure) => console.log(failure.name, failure.result && (failure.result.status || failure.result.error), failure.url));
}
if (supplementalFailures.length) {
  console.log('FAILED SUPPLEMENTAL');
  supplementalFailures.forEach((failure) => console.log(failure.identifier, failure.name, JSON.stringify(failure.first), JSON.stringify(failure.last)));
}

if (distinct < 300) {
  console.error('Refusing to write snapshot below 300 distinct reciters:', distinct);
  process.exit(1);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + '\n');
console.log('Wrote', outPath);

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = dirname(import.meta.dirname);

function loadCatalog() {
  const sandbox = {
    console, URL, AbortController, setTimeout, clearTimeout, Map, Set, Promise, Date, Event,
    localStorage: { getItem() { return null; }, setItem() {} },
    document: { addEventListener() {}, dispatchEvent() {} }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.RECITERS_AUTOLOAD = false;
  vm.runInNewContext(readFileSync(join(root, 'assets/js/reciter-identity.js'), 'utf8'), sandbox, { filename: 'reciter-identity.js' });
  vm.runInNewContext(readFileSync(join(root, 'assets/js/reciters-data.js'), 'utf8'), sandbox, { filename: 'reciters-data.js' });
  return sandbox;
}

const catalog = loadCatalog();
const { sameReciter } = catalog;

assert.equal(sameReciter('عبدالله بصفر', 'عبد الله بصفر'), true);
assert.equal(sameReciter('عبد الله بصفر', 'عبد الله خياط'), false);
assert.equal(sameReciter('عبدالله الخلف', 'عبدالله بصفر'), false);
assert.equal(sameReciter('حاتم فريد', 'حاتم فريد الواعر'), true);
assert.equal(sameReciter('صابر عبد الحكم', 'صابر عبدالحكم'), true);
assert.equal(sameReciter('يحيى حوى', 'يحيى حوا'), true);
assert.equal(sameReciter('علي الحذيفي', 'علي بن عبدالرحمن الحذيفي'), true);
assert.equal(sameReciter('صلاح بوخاطر', 'صلاح بو خاطر'), true);
assert.equal(sameReciter('محمد حسان', 'محمد حسن'), false);
assert.equal(sameReciter('مشاري العفاسي', 'مشاري راشد العفاسي'), true);

const snapshot = JSON.parse(readFileSync(join(root, 'assets/data/reciters-snapshot.json'), 'utf8'));
assert.equal(snapshot.version, 1);
assert.ok(Array.isArray(snapshot.entries));
const identities = new Set(snapshot.entries.map((entry) => entry.providerId));
assert.ok(identities.size >= 300, `expected at least 300 reciters, got ${identities.size}`);
assert.equal(snapshot.distinctReciters, identities.size);
const ids = new Set();
for (const entry of snapshot.entries) {
  assert.equal(ids.has(entry.id), false, `duplicate id ${entry.id}`);
  ids.add(entry.id);
  assert.ok(entry.readerName && entry.providerId && entry.narration && entry.name);
  assert.equal(JSON.stringify(entry).includes('http://'), false);
  if (entry.source === 'mp3quran') {
    const base = new URL(entry.mp3base);
    assert.equal(base.protocol, 'https:');
    assert.equal(base.hostname.endsWith('.mp3quran.net'), true);
  } else if (entry.source === 'islamic-network') {
    assert.match(entry.edition, /^ar\.[a-z0-9-]+$/);
  } else if (entry.source === 'quranicaudio') {
    assert.match(entry.qaPath, /^[a-z0-9][a-z0-9_./-]*\/$/);
    assert.equal(entry.qaPath.includes('..'), false);
  } else {
    assert.fail(`unknown source ${entry.source}`);
  }
  if (entry.surahs) {
    assert.ok(Array.isArray(entry.surahs) && entry.surahs.length > 0 && entry.surahs.length < 114);
    entry.surahs.forEach((surah) => assert.ok(Number.isInteger(surah) && surah >= 1 && surah <= 114));
  }
  const url = catalog.getSurahUrl(entry, 1);
  assert.equal(url.startsWith('https://'), true, url);
}
assert.equal(ids.has('1'), true);

assert.equal(catalog.getSurahUrl({ source: 'islamic-network', edition: 'ar.example' }, 14), 'https://cdn.islamic.network/quran/audio-surah/128/ar.example/14.mp3');
assert.equal(catalog.getSurahUrl({ source: 'quranicaudio', qaPath: 'asim_abdulaleem/' }, 2), 'https://download.quranicaudio.com/quran/asim_abdulaleem/002.mp3');
assert.equal(catalog.getSurahUrl({ mp3base: 'http://cdn.mp3quran.net/x/' }, 1), 'https://mp3quran.net/');
assert.equal(catalog.getSurahUrl({ source: 'islamic-network', edition: '../secret' }, 1), 'https://mp3quran.net/');
assert.equal(catalog.getSurahUrl({ source: 'quranicaudio', qaPath: '../secret/' }, 1), 'https://mp3quran.net/');

const mapped = catalog.mapMp3Reciters({
  reciters: [
    { id: 9, name: 'قارئ تجريبي', moshaf: [
      { id: 4, name: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/demo/r1/', surah_list: '1,2,3' },
      { id: 5, name: 'ورش', server: 'http://cdn.mp3quran.net/audio/demo/r2/', surah_list: '1' },
      { id: 6, name: 'خارج المصدر', server: 'https://example.com/audio/', surah_list: '1' }
    ] }
  ]
});
assert.equal(mapped.length, 1);
assert.equal(Array.from(mapped[0].surahs).join(','), '1,2,3');
assert.equal(mapped[0].providerId, 'mp3quran:9');

const merged = catalog.mergeReciterCatalog([
  { id: '1', providerId: 'mp3quran:9', source: 'mp3quran', mp3ReciterId: 9, mp3MoshafId: 4, readerName: 'قارئ تجريبي', narration: 'قديم', name: 'قارئ تجريبي — قديم', mp3base: 'https://cdn.mp3quran.net/audio/old/' },
  { id: 'in-ar.extra', providerId: 'in:ar.extra', source: 'islamic-network', edition: 'ar.extra', readerName: 'قارئ إضافي', narration: 'تلاوة مرتلة', name: 'قارئ إضافي — تلاوة مرتلة' },
  { id: 'in-ar.same', providerId: 'in:ar.same', source: 'islamic-network', edition: 'ar.same', readerName: 'قارئ تجريبي', narration: 'نسخة أخرى', name: 'قارئ تجريبي — نسخة أخرى' }
], mapped);
assert.equal(merged.find((entry) => entry.mp3MoshafId === 4).id, '1');
assert.equal(merged.find((entry) => entry.mp3MoshafId === 4).mp3base, 'https://cdn.mp3quran.net/audio/demo/r1/');
assert.equal(merged.some((entry) => entry.id === 'in-ar.extra'), true);
assert.equal(merged.some((entry) => entry.id === 'in-ar.same'), false);
const blocked = catalog.mergeReciterCatalog([], [{ mp3ReciterId: 51, mp3MoshafId: 53, providerId: 'mp3quran:51', source: 'mp3quran', readerName: 'عبدالباسط عبدالصمد', narration: 'حفص', name: 'عبدالباسط عبدالصمد — حفص', mp3base: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/' }], snapshot.excluded);
assert.equal(blocked.length, 0);

const offline = loadCatalog();
const snapshotBody = readFileSync(join(root, 'assets/data/reciters-snapshot.json'), 'utf8');
offline.fetch = async (url) => {
  if (String(url).includes('reciters-snapshot.json')) return { ok: true, json: async () => JSON.parse(snapshotBody) };
  throw new Error('api down');
};
const loaded = await offline.loadAllReciters();
assert.equal(offline.RECITERS_STATUS, 'snapshot');
assert.ok(new Set(loaded.map((entry) => entry.providerId)).size >= 300);
assert.equal(loaded.some((entry) => entry.id === '1' && entry.photo), true);

console.log(`Reciter checks passed: ${identities.size} distinct reciters, ${snapshot.entries.length} recordings.`);

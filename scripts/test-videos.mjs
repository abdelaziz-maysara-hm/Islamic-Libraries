import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  balanceSections,
  classifySection,
  isAlafasyText,
  passesQuality,
  refineSheikh,
  sheikhFor,
} from './video-catalog-lib.mjs';

const root = new URL('..', import.meta.url);
const rules = { minDuration: 45, maxDuration: 12600, minArabicLetters: 12 };

test('lesson titles land in the expected section', () => {
  assert.equal(classifySection('sharawi', 'تفسير سورة الفاتحة'), 'tafsir');
  assert.equal(classifySection('minshawi', 'سورة البقرة للشيخ المنشاوي'), 'tilawa');
  assert.equal(classifySection('minshawi', 'أنشودة جديدة طويلة'), null);
  assert.equal(classifySection('husary', 'سورة يس للشيخ مشاري راشد العفاسي'), null);
  assert.equal(isAlafasyText('Mishary Alafasy'), true);
  assert.equal(classifySection('binbaz', 'حكم الصلاة للمسافر'), 'fiqh');
  assert.equal(classifySection('bouti', 'فقه السيرة النبوية: مقدمة'), 'seerah');
  assert.equal(classifySection('uthaymeen', 'شرح رياض الصالحين'), 'hadith');
  assert.equal(classifySection('bouti', 'كبرى اليقينيات الكونية'), 'aqeedah');
  assert.equal(classifySection('ragheb', 'رقائق تاريخية'), 'tazkiyah');
});

test('quality filter keeps real lesson rows and drops clips without enough Arabic', () => {
  assert.equal(passesQuality({
    youtubeId: 'O84qzzW08dw',
    duration: 2888,
    title: 'تفسير سورة الفاتحة للشيخ الشعراوي',
  }, rules), true);
  assert.equal(passesQuality({
    youtubeId: 'not-an-id',
    duration: 120,
    title: 'درس مكتمل في الفقه الإسلامي',
  }, rules), false);
  assert.equal(passesQuality({
    youtubeId: 'abcdefghijk',
    duration: 20,
    title: 'مقطع قصير جدا من الدرس',
  }, rules), false);
  assert.equal(passesQuality({
    youtubeId: 'abcdefghijk',
    duration: 400,
    title: 'English lesson title only',
  }, rules), false);
  assert.equal(passesQuality({
    youtubeId: 'abcdefghijk',
    duration: 400,
    title: 'سورة البقرة للشيخ مشاري راشد العفاسي',
  }, rules), false);
});

test('a guest teacher named in the title is not labeled as the channel owner', () => {
  assert.equal(
    refineSheikh('uthaymeen', 'برنامج تيسير الفقه للشيخ سعد الشتري الحلقة 315', 'الشيخ محمد بن صالح العثيمين'),
    'الشيخ سعد الشتري',
  );
  assert.equal(
    refineSheikh('uthaymeen', 'شرح كتاب الزكاة من زاد المستقنع للشيخ ابن عثيمين 3', 'الشيخ محمد بن صالح العثيمين'),
    'الشيخ محمد بن صالح العثيمين',
  );
});

test('islamweb lessons keep a named teacher when the title has one', () => {
  assert.equal(
    sheikhFor({ key: 'islamweb', sheikh: 'إسلام ويب' }, 'شرح الأربعين | الشيخ مختار مؤمن | إسلام ويب'),
    'الشيخ مختار مؤمن',
  );
  assert.equal(sheikhFor({ key: 'binbaz', sheikh: 'الشيخ عبد العزيز بن باز' }, 'أي عنوان'), 'الشيخ عبد العزيز بن باز');
});

test('section targets are filled from surplus lessons without dropping earlier picks', () => {
  const groups = {
    fiqh: [{ youtubeId: 'aaaaaaaaaaa' }, { youtubeId: 'bbbbbbbbbbb' }],
    tafsir: [{ youtubeId: 'ccccccccccc' }],
  };
  const selected = balanceSections(groups, { fiqh: 1, tafsir: 5 }, 4);
  assert.deepEqual(selected.get('tafsir').map((item) => item.youtubeId), ['ccccccccccc']);
  assert.equal(selected.get('fiqh').length, 2);
});

test('verified video chunks match the manifest', () => {
  const sources = JSON.parse(readFileSync(new URL('../scripts/video-sources.json', import.meta.url), 'utf8'));
  const context = { window: {} };
  runInNewContext(readFileSync(new URL('../assets/js/videos-manifest.js', import.meta.url), 'utf8'), context);
  const manifest = context.window.VIDEOS_MANIFEST;
  assert.equal(manifest.total, sources.target);
  assert.equal(manifest.fields.join(','), 'id,title,sheikh,section,youtubeId,url,playlist,duration,verified');
  const loaded = [];
  for (const chunk of manifest.chunks) {
    const file = new URL('../assets/js/' + chunk.file, import.meta.url);
    runInNewContext(readFileSync(file, 'utf8'), context);
    assert.equal(chunk.count > 0, true);
  }
  for (const part of context.window.VIDEOS_PARTS) {
    assert.equal(part.rows.length > 0, true);
    loaded.push(...part.rows);
  }
  assert.equal(loaded.length, manifest.total);
  assert.equal(manifest.chunks.reduce((sum, chunk) => sum + chunk.count, 0), manifest.total);
  const seen = new Set();
  const counts = {};
  for (const row of loaded) {
    const [id, title, sheikh, section, youtubeId, url, playlist, duration, verified] = row;
    assert.equal(id, `v-${youtubeId}`);
    assert.match(youtubeId, /^[A-Za-z0-9_-]{11}$/);
    assert.equal(url, `https://www.youtube.com/watch?v=${youtubeId}`);
    assert.equal(verified, true);
    assert.equal(typeof title, 'string');
    assert.equal(title.trim().length > 0, true);
    assert.equal(sheikh.trim().length > 0, true);
    assert.equal(Number.isInteger(duration), true);
    assert.equal(duration >= rules.minDuration && duration <= rules.maxDuration, true);
    if (playlist != null) assert.match(playlist, /^[A-Za-z0-9_-]{8,80}$/);
    assert.equal(seen.has(youtubeId), false, youtubeId);
    seen.add(youtubeId);
    counts[section] = (counts[section] || 0) + 1;
  }
  for (const section of manifest.sections) {
    assert.equal(counts[section.id], section.count, section.id);
    assert.equal(section.page, `videos-${section.id}.html`);
  }
  assert.equal(manifest.sections.reduce((sum, section) => sum + section.count, 0), manifest.total);
  for (const youtubeId of sources.featured) assert.equal(seen.has(youtubeId), true, youtubeId);
  for (const row of loaded) {
    const blob = row.join(' ');
    assert.equal(/عفاسي|alafasy|mishary|mishari/i.test(blob), false, row[4]);
  }
  assert.equal(manifest.channels.some((channel) => /alafasy/i.test(channel.authorHost || '')), false);
  const catalogSource = readFileSync(new URL('../assets/js/videos-catalog.js', import.meta.url), 'utf8');
  assert.equal(catalogSource.includes('innerHTML'), false);
  assert.equal(catalogSource.includes('youtube-nocookie.com/embed/'), true);
  const chunkDir = join(fileURLToPath(root), 'assets', 'js', 'videos');
  const files = readdirSync(chunkDir).filter((file) => file.endsWith('.js'));
  assert.equal(files.length, manifest.chunks.length);
});

function fileURLToPath(url) {
  return decodeURIComponent(url.pathname);
}

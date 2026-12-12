import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SECTION_NAMES,
  SECTIONS,
  balanceSections,
  chunkRows,
  classifySection,
  cleanTitle,
  dedupeTitles,
  passesQuality,
  sheikhFor,
  takeDiverse,
} from './video-catalog-lib.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcesPath = join(root, 'scripts', 'video-sources.json');
const manifestPath = join(root, 'assets', 'js', 'videos-manifest.js');
const chunkDirectory = join(root, 'assets', 'js', 'videos');
const fields = ['id', 'title', 'sheikh', 'section', 'youtubeId', 'url', 'playlist', 'duration', 'verified'];

function ytDlpEnv() {
  const home = process.env.HOME || '';
  const path = `${home}/.local/bin:${process.env.PATH || ''}`;
  return { ...process.env, PATH: path };
}

function runYtDlp(url) {
  const binary = process.env.YT_DLP || 'yt-dlp';
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(binary, [
      '--flat-playlist',
      '--ignore-errors',
      '--no-warnings',
      '--print',
      '%(id)s\t%(title)s\t%(duration)s',
      url,
    ], { env: ytDlpEnv() });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    child.on('error', rejectRun);
    child.on('close', (code) => {
      const stdout = Buffer.concat(out).toString('utf8');
      const stderr = Buffer.concat(err).toString('utf8');
      if (!stdout.trim() && code !== 0) {
        rejectRun(new Error(`yt-dlp failed for ${url}: ${stderr.trim() || code}`));
        return;
      }
      resolveRun(stdout);
    });
  });
}

function parseRows(stdout, channel, playlist) {
  const rows = [];
  for (const line of stdout.split('\n')) {
    if (!line.trim()) continue;
    const [youtubeId, title, durationRaw] = line.split('\t');
    const duration = Number(durationRaw);
    rows.push({
      channel: channel.key,
      youtubeId: youtubeId || '',
      title: title || '',
      duration: Number.isInteger(duration) ? duration : null,
      playlist,
      featured: false,
    });
  }
  return rows;
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

async function oembed(youtubeId) {
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}&format=json`;
  let lastError = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; IslamicLibrariesVideoCatalog/1.0; +https://islamiclibraries.com)',
          Accept: 'application/json',
        },
      });
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`HTTP ${response.status}`);
        await new Promise((resolveWait) => setTimeout(resolveWait, 1000 * (2 ** attempt)));
        continue;
      }
      if (!response.ok) return { ok: false, status: response.status };
      const data = await response.json();
      return { ok: true, status: response.status, data };
    } catch (error) {
      lastError = error;
      await new Promise((resolveWait) => setTimeout(resolveWait, 1000 * (2 ** attempt)));
    }
  }
  return { ok: false, status: 0, error: String(lastError?.message || lastError) };
}

function authorMatches(data, authorHost) {
  const authorUrl = String(data?.author_url || '');
  return authorUrl.toLowerCase().includes(String(authorHost || '').toLowerCase());
}

function playlistFromUrl(url) {
  try {
    const id = new URL(url).searchParams.get('list');
    if (!id || id.startsWith('UU') || id.startsWith('FL')) return null;
    return id;
  } catch {
    return null;
  }
}

async function extractChannel(channel) {
  const jobs = [];
  if (channel.uploads) jobs.push({ url: channel.uploads, playlist: null });
  for (const playlist of channel.playlists || []) {
    jobs.push({
      url: `https://www.youtube.com/playlist?list=${playlist}`,
      playlist,
    });
  }
  const extracted = await mapPool(jobs, 4, async (job) => {
    const stdout = await runYtDlp(job.url);
    return parseRows(stdout, channel, job.playlist || playlistFromUrl(job.url));
  });
  return extracted.flat();
}

function prepareCandidates(raw, sources) {
  const featured = new Set(sources.featured || []);
  const channels = new Map(sources.channels.map((channel) => [channel.key, channel]));
  const seen = new Set();
  const quality = [];
  for (const item of raw) {
    if (seen.has(item.youtubeId)) continue;
    seen.add(item.youtubeId);
    item.featured = featured.has(item.youtubeId);
    item.title = cleanTitle(item.title);
    if (!passesQuality(item, sources)) continue;
    const channel = channels.get(item.channel);
    let section = classifySection(item.channel, item.title);
    if (!section && channel?.allowDefault) section = channel.allowDefault;
    if (!section || !SECTIONS.includes(section)) continue;
    item.section = section;
    item.sheikh = sheikhFor(channel, item.title);
    quality.push(item);
  }
  const grouped = Object.fromEntries(SECTIONS.map((section) => [section, []]));
  for (const item of dedupeTitles(quality)) grouped[item.section].push(item);
  const preselected = [];
  for (const section of SECTIONS) {
    const chosen = takeDiverse(grouped[section], sources.preselect[section] || 0, sources.mix[section]);
    for (const item of grouped[section]) {
      if (item.featured && !chosen.some((candidate) => candidate.youtubeId === item.youtubeId)) chosen.push(item);
    }
    preselected.push(...chosen);
  }
  return { groupedCounts: Object.fromEntries(SECTIONS.map((section) => [section, grouped[section].length])), preselected };
}

async function verifyAll(items, channels) {
  const byKey = new Map(channels.map((channel) => [channel.key, channel]));
  let verified = 0;
  let rejected = 0;
  const kept = [];
  await mapPool(items, 8, async (item, index) => {
    const result = await oembed(item.youtubeId);
    const channel = byKey.get(item.channel);
    const data = result.data;
    const unavailable = !result.ok || !data?.title || /unavailable|private video|deleted video/i.test(data.title);
    const trusted = !unavailable && authorMatches(data, channel.authorHost);
    if (!trusted) {
      rejected += 1;
    } else {
      const title = cleanTitle(data.title);
      item.title = arabicLettersSafe(title) >= 8 ? title : item.title;
      item.authorName = data.author_name || '';
      item.authorUrl = data.author_url || '';
      item.verified = true;
      kept.push(item);
      verified += 1;
    }
    if ((index + 1) % 200 === 0 || index + 1 === items.length) {
      console.log(`oEmbed ${index + 1}/${items.length} verified=${verified} rejected=${rejected}`);
    }
  });
  return { kept, verified, rejected };
}

function arabicLettersSafe(value) {
  return (String(value || '').match(/[\u0600-\u06FF]/g) || []).length;
}

function toRow(item) {
  return [
    `v-${item.youtubeId}`,
    item.title,
    item.sheikh,
    item.section,
    item.youtubeId,
    `https://www.youtube.com/watch?v=${item.youtubeId}`,
    item.playlist || null,
    item.duration,
    true,
  ];
}

function uniqueItems(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.youtubeId)) return false;
    seen.add(item.youtubeId);
    return true;
  });
}

function capSelection(selected, target) {
  const next = new Map();
  for (const [section, items] of selected) next.set(section, uniqueItems(items));
  const countOf = () => [...next.values()].reduce((sum, items) => sum + items.length, 0);
  while (countOf() > target) {
    const largest = [...next.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    const removable = largest[1].findLastIndex((item) => !item.featured);
    if (removable < 0) break;
    largest[1].splice(removable, 1);
  }
  return next;
}

async function writeCatalog(selected, sources) {
  await rm(chunkDirectory, { recursive: true, force: true });
  await mkdir(chunkDirectory, { recursive: true });
  const sections = [];
  const chunks = [];
  const channelCounts = new Map();
  const writes = [];
  let total = 0;
  for (const section of SECTIONS) {
    const items = uniqueItems(selected.get(section) || []).sort((a, b) => a.youtubeId.localeCompare(b.youtubeId));
    total += items.length;
    sections.push({
      id: section,
      name: SECTION_NAMES[section],
      page: `videos-${section}.html`,
      count: items.length,
    });
    const parts = chunkRows(items.map(toRow), sources.chunkSize || 250);
    parts.forEach((part, index) => {
      const file = `videos-chunk-${section}-${String(index + 1).padStart(2, '0')}.js`;
      chunks.push({ file: `videos/${file}`, section, count: part.length });
      const source = `window.VIDEOS_PARTS = window.VIDEOS_PARTS || [];\nwindow.VIDEOS_PARTS.push(${JSON.stringify({ section, rows: part })});\n`;
      writes.push(writeFile(join(chunkDirectory, file), source));
    });
    for (const item of items) channelCounts.set(item.channel, (channelCounts.get(item.channel) || 0) + 1);
  }
  const channelMeta = sources.channels.map((channel) => ({
    key: channel.key,
    sheikh: channel.sheikh,
    authorHost: channel.authorHost,
    count: channelCounts.get(channel.key) || 0,
  })).filter((channel) => channel.count > 0);
  const manifest = {
    version: 1,
    generatedOn: '2026-12-12',
    total,
    fields,
    verification: 'yt-dlp flat playlist metadata, then YouTube oEmbed HTTP 200 with author_url matching the source channel',
    sections,
    channels: channelMeta,
    chunks,
  };
  writes.push(writeFile(manifestPath, `window.VIDEOS_MANIFEST = ${JSON.stringify(manifest, null, 2)};\n`));
  await Promise.all(writes);
  return { total, sections, channelMeta };
}

async function main() {
  const sources = JSON.parse(await readFile(sourcesPath, 'utf8'));
  console.log('Extracting playlist metadata with yt-dlp (no video downloads)...');
  const extracted = await mapPool(sources.channels, 3, async (channel) => {
    const rows = await extractChannel(channel);
    console.log(`${channel.key}: ${rows.length} rows`);
    return rows;
  });
  const raw = extracted.flat();
  const { groupedCounts, preselected } = prepareCandidates(raw, sources);
  console.log('Classified pools', groupedCounts);
  console.log(`Preselected for oEmbed: ${preselected.length}`);
  const { kept, verified, rejected } = await verifyAll(preselected, sources.channels);
  const verifiedGroups = Object.fromEntries(SECTIONS.map((section) => [section, []]));
  const featuredIds = new Set(sources.featured || []);
  for (const item of kept) verifiedGroups[item.section].push(item);
  for (const section of SECTIONS) {
    verifiedGroups[section] = takeDiverse(verifiedGroups[section], verifiedGroups[section].length, sources.mix[section]);
  }
  let selected = balanceSections(verifiedGroups, sources.targets, sources.target);
  const chosenIds = new Set([...selected.values()].flat().map((item) => item.youtubeId));
  for (const item of kept) {
    if (!featuredIds.has(item.youtubeId) || chosenIds.has(item.youtubeId)) continue;
    const list = selected.get(item.section) || [];
    list.push(item);
    selected.set(item.section, list);
    chosenIds.add(item.youtubeId);
  }
  selected = capSelection(selected, sources.target);
  const written = await writeCatalog(selected, sources);
  const sample = [...selected.values()].flat().slice(0, 6).map((item) => ({
    id: item.youtubeId,
    author: item.authorName,
    section: item.section,
    title: item.title,
  }));
  console.log(JSON.stringify({
    extracted: raw.length,
    preselected: preselected.length,
    verified,
    rejected,
    written: written.total,
    sections: written.sections,
    channels: written.channelMeta,
    sample,
  }, null, 2));
  if (written.total < 1) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

const SECTIONS = ['tafsir', 'fiqh', 'seerah', 'aqeedah', 'hadith', 'tazkiyah', 'tilawa'];

const SECTION_NAMES = {
  tafsir: 'التفسير',
  fiqh: 'الفقه',
  seerah: 'السيرة النبوية',
  aqeedah: 'العقيدة',
  hadith: 'الحديث',
  tazkiyah: 'التزكية',
  tilawa: 'التلاوات',
};

const BLOCKED_TITLE = /بث مباشر|shorts|شورت|#short|بنين و\s*بنات|فتبينوا|انحياز(?:ه)? للنظام/i;
const ALAFASY_TEXT = /عفاسي|مشاري راشد|alafasy|mishary|mishari/i;
const TILAWA_CHANNELS = new Set([
  'minshawi', 'husary', 'abdulbasit', 'maher', 'dosari', 'qatami', 'ghamdi', 'sudais', 'idris', 'sobhi',
]);

function isAlafasyText(value) {
  return ALAFASY_TEXT.test(String(value || ''));
}

function arabicLetters(value) {
  return (String(value || '').match(/[\u0600-\u06FF]/g) || []).length;
}

function cleanTitle(value) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u2028\u2029]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

function classifySection(channelKey, title) {
  const text = String(title || '');
  if (isAlafasyText(text)) return null;
  if (TILAWA_CHANNELS.has(channelKey)) {
    if (/نشيد|أنشود|معلقة|أذان|قصيدة/.test(text)) return null;
    if (/سورة|جزء\s|تلاوة/.test(text)) return 'tilawa';
    return null;
  }
  if (/تفسير|خواطر|أسباب النزول|علوم القرآن|إعجاز القرآن/.test(text)) return 'tafsir';
  if (/عقيدة|توحيد|أسماء الله|الصفات|نواقض الإسلام|الواسطية|القواعد المثلى|ثلاثة الأصول|كتاب التوحيد|أركان الإيمان|اليقينيات|اليوم الآخر|الدجال|أشراط الساعة/.test(text)) return 'aqeedah';
  if (/حديث|بخاري|مسلم|الترمذي|السنن|سنن أبي|سنن ابن|مصطلح الحديث|نخبة الفكر|البيقونية|الأربعين|عمدة الأحكام|بلوغ المرام|مجالس سماع|رياض الصالحين/.test(text)) return 'hadith';
  if (/سيرة|غزوة|مغازي|الهجرة|البعثة|شمائل|الصحابة|الخلافة الراشدة|مولد|رسول الله|أبي بكر|أبو بكر الصديق|الفتنة الكبرى|الإسراء والمعراج|قصص الأنبياء/.test(text)) return 'seerah';
  if (/فقه|طهارة|وضوء|غسل|تيمم|صلاة|صيام|زكاة|حج|عمرة|نكاح|طلاق|ظهار|بيوع|ربا|معاملات|حدود|جنايات|فرائض|مواريث|زاد المستقنع|دليل الطالب/.test(text)) return 'fiqh';
  if (/تزكية|رقائق|أخلاق|آداب|زهد|خشوع|توبة|تقوى|ورع/.test(text)) return 'tazkiyah';
  return null;
}

function passesQuality(video, rules) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(video.youtubeId || '')) return false;
  if (!Number.isInteger(video.duration)) return false;
  if (video.duration < rules.minDuration || video.duration > rules.maxDuration) return false;
  const title = cleanTitle(video.title);
  if (arabicLetters(title) < rules.minArabicLetters) return false;
  if (isAlafasyText(title) || BLOCKED_TITLE.test(title)) return false;
  return true;
}

function normalizeTitleKey(value) {
  return cleanTitle(value)
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function lessonScore(video) {
  const duration = video.duration;
  let score = 0;
  if (duration >= 600 && duration <= 5400) score += 100;
  else if (duration >= 180) score += 70;
  else if (duration >= 90) score += 40;
  else score += 10;
  if (/تفسير|شرح|سلسلة|درس|حلقة|مجلس/.test(video.title)) score += 15;
  if (video.featured) score += 1000;
  return score;
}

function compareLessons(a, b) {
  return lessonScore(b) - lessonScore(a) || a.youtubeId.localeCompare(b.youtubeId);
}

function dedupeTitles(items) {
  const best = new Map();
  for (const item of items) {
    const key = `${item.channel}\n${normalizeTitleKey(item.title)}`;
    const previous = best.get(key);
    if (!previous || compareLessons(item, previous) < 0) best.set(key, item);
  }
  return [...best.values()];
}

function takeDiverse(pool, limit, mix) {
  const sorted = [...pool].sort(compareLessons);
  if (!limit) return [];
  const buckets = new Map();
  for (const item of sorted) {
    const list = buckets.get(item.channel) || [];
    list.push(item);
    buckets.set(item.channel, list);
  }
  const channels = mix && Object.keys(mix).length ? Object.keys(mix) : [...buckets.keys()];
  for (const channel of buckets.keys()) {
    if (!channels.includes(channel)) channels.push(channel);
  }
  const caps = new Map(channels.map((channel) => [
    channel,
    mix && mix[channel] != null ? Math.max(0, Math.round(limit * mix[channel])) : limit,
  ]));
  const chosen = [];
  const used = new Set();
  const cursors = new Map(channels.map((channel) => [channel, 0]));
  function pull(channel, respectCap) {
    const bucket = buckets.get(channel) || [];
    let cursor = cursors.get(channel) || 0;
    const taken = chosen.reduce((sum, item) => sum + (item.channel === channel ? 1 : 0), 0);
    if (respectCap && taken >= (caps.get(channel) ?? 0)) return false;
    while (cursor < bucket.length && used.has(bucket[cursor].youtubeId)) cursor += 1;
    if (cursor >= bucket.length) {
      cursors.set(channel, cursor);
      return false;
    }
    const item = bucket[cursor];
    cursors.set(channel, cursor + 1);
    used.add(item.youtubeId);
    chosen.push(item);
    return true;
  }
  let progressed = true;
  while (chosen.length < limit && progressed) {
    progressed = false;
    for (const channel of channels) {
      if (chosen.length >= limit) break;
      if (pull(channel, true)) progressed = true;
    }
  }
  progressed = true;
  while (chosen.length < limit && progressed) {
    progressed = false;
    for (const channel of channels) {
      if (chosen.length >= limit) break;
      if (pull(channel, false)) progressed = true;
    }
  }
  return chosen;
}

function balanceSections(groups, targets, total) {
  const selected = new Map();
  let count = 0;
  for (const [section, target] of Object.entries(targets)) {
    const pool = groups[section] || [];
    const take = pool.slice(0, Math.min(target, pool.length));
    selected.set(section, take);
    count += take.length;
  }
  const fillOrder = ['fiqh', 'tafsir', 'hadith', 'seerah', 'tilawa', 'aqeedah', 'tazkiyah'];
  for (const section of fillOrder) {
    const pool = groups[section] || [];
    const chosen = selected.get(section) || [];
    const seen = new Set(chosen.map((item) => item.youtubeId));
    for (const item of pool) {
      if (count >= total) break;
      if (seen.has(item.youtubeId)) continue;
      chosen.push(item);
      seen.add(item.youtubeId);
      count += 1;
    }
    selected.set(section, chosen);
    if (count >= total) break;
  }
  return selected;
}

function tidySheikh(name) {
  return String(name || '')
    .replace(/^الشيخ\s+(?:د\.|الدكتور)\s+/, 'الدكتور ')
    .replace(/\s+/g, ' ')
    .trim();
}

function refineSheikh(channelKey, title, fallback) {
  const match = String(title || '').match(/للشيخ\s+([^|]{3,60})/);
  if (!match || channelKey === 'islamweb') return fallback;
  let name = match[1]
    .replace(/رحمه الله[\s\S]*/, '')
    .replace(/حفظه الله[\s\S]*/, '')
    .replace(/الحلقة[\s\S]*/, '')
    .replace(/\d+/g, '')
    .replace(/[-–—#].*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (name.length < 4 || name.length > 40) return fallback;
  const token = {
    uthaymeen: 'عثيمين',
    binbaz: 'باز',
    sharawi: 'شعراوي',
    bouti: 'بوطي',
    ragheb: 'سرجاني',
    minshawi: 'منشا',
    husary: 'حصر',
    abdulbasit: 'باسط',
    maher: 'معيقل',
    dosari: 'دوسر',
    qatami: 'قطام',
    ghamdi: 'غامد',
    sudais: 'سديس',
    idris: 'بكر',
    sobhi: 'صبحي',
  }[channelKey];
  if (token && name.includes(token)) return fallback;
  name = name.replace(/^الشيخ\s+/, '');
  return tidySheikh(`الشيخ ${name}`);
}

function sheikhFor(channel, title) {
  const named = channel.key === 'islamweb' ? null : refineSheikh(channel.key, title, null);
  if (named) return named;
  if (channel.key !== 'islamweb') return tidySheikh(channel.sheikh);
  const match = String(title || '').match(/(الشيخ|الدكتور|د\.)\s+([^|]{3,60})/);
  if (!match) return 'إسلام ويب';
  let name = match[2].replace(/رحمه الله.*/, '').replace(/حفظه الله.*/, '').trim();
  name = name.split(/\s{2,}|،/)[0].replace(/\s+/g, ' ').trim();
  if (name.length < 6 || name.length > 50) return 'إسلام ويب';
  if (match[1] === 'الشيخ') return tidySheikh(`الشيخ ${name.replace(/^الشيخ\s+/, '')}`);
  return tidySheikh(`الدكتور ${name.replace(/^الدكتور\s+/, '')}`);
}

function chunkRows(rows, size) {
  const chunks = [];
  for (let index = 0; index < rows.length; index += size) chunks.push(rows.slice(index, index + size));
  return chunks;
}

export {
  BLOCKED_TITLE,
  SECTION_NAMES,
  SECTIONS,
  arabicLetters,
  balanceSections,
  chunkRows,
  classifySection,
  cleanTitle,
  isAlafasyText,
  compareLessons,
  dedupeTitles,
  lessonScore,
  normalizeTitleKey,
  passesQuality,
  refineSheikh,
  sheikhFor,
  tidySheikh,
  takeDiverse,
};

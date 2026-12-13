/* =========================================================
   بيانات القراء.
   القائمة القصيرة أدناه تبقى للاستخدام دون شبكة وللحفاظ على المعرفات والصور.
   الفهرس الكامل (300+ قارئ) في assets/data/reciters-snapshot.json،
   ويُحدَّث فهرس mp3quran من واجهته عند توفر الشبكة.
   ========================================================= */

window.SURAH_NAMES = [
  "الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
  "الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم",
  "لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر",
  "فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق",
  "الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة",
  "الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج",
  "نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس",
  "التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد",
  "الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات",
  "القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر",
  "المسد","الإخلاص","الفلق","الناس"
];

window.getSurahUrl = function(reciter, surahNum) {
  const number = Number(surahNum);
  if (!reciter || !Number.isInteger(number) || number < 1 || number > 114) return 'https://mp3quran.net/';
  const padded = String(number).padStart(3, '0');
  if (reciter.source === 'islamic-network' && /^ar\.[a-z0-9-]+$/.test(reciter.edition || '')) {
    return 'https://cdn.islamic.network/quran/audio-surah/128/' + reciter.edition + '/' + number + '.mp3';
  }
  if (reciter.source === 'quranicaudio' && typeof reciter.qaPath === 'string' && /^[a-z0-9][a-z0-9_./-]*\/$/.test(reciter.qaPath) && !reciter.qaPath.includes('..')) {
    return 'https://download.quranicaudio.com/quran/' + reciter.qaPath + padded + '.mp3';
  }
  if (reciter.mp3base) {
    try {
      const base = new URL(reciter.mp3base);
      if (base.protocol === 'https:' && base.hostname.endsWith('.mp3quran.net') && !base.search && !base.hash) {
        return base.href.replace(/\/$/, '') + '/' + padded + '.mp3';
      }
    } catch (error) {}
  }
  return 'https://mp3quran.net/';
};

window.RECITERS = [

  /* ──────── المسجد الحرام ──────── */
  {
    id:1, name:"عبد الرحمن السديس", photo:"assets/img/reciters/sudais.jpg", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server11.mp3quran.net/sds/"
  },
  {
    id:2, name:"سعود الشريم", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server7.mp3quran.net/shur/"
  },
  {
    id:3, name:"ماهر المعيقلي", photo:"assets/img/reciters/muaiqly.jpg", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server12.mp3quran.net/maher/"
  },
  {
    id:4, name:"بندر بليلة", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server6.mp3quran.net/balilah/"
  },
  {
    id:5, name:"خليفة الطنيجي", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server12.mp3quran.net/tnjy/"
  },

  /* ──────── المسجد النبوي ──────── */
  {
    id:6, name:"علي الحذيفي", photo:"assets/img/reciters/hudhaify.jpg", flag:"🇸🇦", category:"madinah", categoryLabel:"المسجد النبوي",
    mp3base:"https://server9.mp3quran.net/hthfi/"
  },
  {
    id:7, name:"محمد أيوب", photo:"assets/img/reciters/ayoub.jpg", flag:"🇸🇦", category:"madinah", categoryLabel:"المسجد النبوي",
    mp3base:"https://server8.mp3quran.net/ayyub/"
  },
  {
    id:8, name:"إبراهيم الأخضر", flag:"🇸🇦", category:"madinah", categoryLabel:"المسجد النبوي",
    mp3base:"https://server6.mp3quran.net/akdr/"
  },
  {
    id:9, name:"صلاح البدير", flag:"🇸🇦", category:"madinah", categoryLabel:"المسجد النبوي",
    mp3base:"https://server6.mp3quran.net/s_bud/"
  },
  {
    id:10, name:"يوسف الشويعي", flag:"🇸🇦", category:"madinah", categoryLabel:"المسجد النبوي",
    mp3base:"https://server9.mp3quran.net/yousef/"
  },

  /* ──────── مصر ──────── */
  {
    id:11, name:"محمود خليل الحصري", photo:"assets/img/reciters/husary.jpg", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server13.mp3quran.net/husr/"
  },
  {
    id:12, name:"عبد الباسط عبد الصمد", photo:"assets/img/reciters/abdulbasit.jpg", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server7.mp3quran.net/basit/"
  },
  {
    id:13, name:"محمد صديق المنشاوي", photo:"assets/img/reciters/minshawi.jpg", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server10.mp3quran.net/minsh/"
  },
  {
    id:14, name:"هاني الرفاعي", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server8.mp3quran.net/hani/"
  },
  {
    id:15, name:"محمد رفعت", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server14.mp3quran.net/refat/"
  },
  {
    id:16, name:"مصطفى إسماعيل", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server8.mp3quran.net/mustafa/"
  },
  {
    id:17, name:"محمد جبريل", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server8.mp3quran.net/jbrl/"
  },
  {
    id:18, name:"إسلام صبحي", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server14.mp3quran.net/islam/Rewayat-Hafs-A-n-Assem/"
  },
  {
    id:19, name:"خالد الجليل", flag:"🇸🇦", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server10.mp3quran.net/jleel/"
  },
  {
    id:20, name:"محمود علي البنا", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server8.mp3quran.net/bna/"
  },
  {
    id:21, name:"أحمد نعينع", flag:"🇪🇬", category:"egypt", categoryLabel:"مصر",
    mp3base:"https://server11.mp3quran.net/ahmad_nu/"
  },

  /* ──────── السعودية ──────── */
  {
    id:22, name:"سعد الغامدي", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server7.mp3quran.net/s_gmd/"
  },
  {
    id:23, name:"ياسر الدوسري", photo:"assets/img/reciters/dosari.jpg", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server11.mp3quran.net/yasser/"
  },
  {
    id:24, name:"أبو بكر الشاطري", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server11.mp3quran.net/shatri/"
  },
  {
    id:25, name:"أحمد العجمي", flag:"🇰🇼", category:"saudi", categoryLabel:"الكويت",
    mp3base:"https://server10.mp3quran.net/ajm/"
  },
  {
    id:26, name:"إدريس أبكر", flag:"🇪🇹", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server6.mp3quran.net/abkr/"
  },
  {
    id:27, name:"عبد العزيز الأحمد", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server11.mp3quran.net/a_ahmed/"
  },
  {
    id:28, name:"عادل الكلباني", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server8.mp3quran.net/a_klb/"
  },
  {
    id:29, name:"عبد الله بصفر", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server6.mp3quran.net/bsfr/"
  },
  {
    id:30, name:"محمد اللحيدان", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server8.mp3quran.net/lhdan/"
  },
  {
    id:31, name:"عبد المحسن القاسم", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server8.mp3quran.net/qasm/"
  },
  {
    id:32, name:"ناصر الماجد", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server14.mp3quran.net/nasser_almajed/"
  },
  {
    id:33, name:"توفيق الصايغ", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server6.mp3quran.net/twfeeq/"
  },
  {
    id:34, name:"علي عبد الله جابر", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server11.mp3quran.net/a_jbr/"
  },
  {
    id:35, name:"وديع اليمني", flag:"🇾🇪", category:"saudi", categoryLabel:"اليمن",
    mp3base:"https://server6.mp3quran.net/wdee3/"
  },
  {
    id:36, name:"محمد صالح علم شاه", flag:"🇵🇰", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server12.mp3quran.net/shah/"
  },
  {
    id:37, name:"أحمد الطرابلسي", flag:"🇱🇾", category:"saudi", categoryLabel:"ليبيا",
    mp3base:"https://server10.mp3quran.net/trabulsi/"
  },

  /* ──────── الكويت ──────── */
  {
    id:38, name:"ناصر القطامي", flag:"🇰🇼", category:"gulf", categoryLabel:"الكويت",
    mp3base:"https://server6.mp3quran.net/qtm/"
  },
  {
    id:39, name:"فارس عباد", flag:"🇸🇦", category:"gulf", categoryLabel:"الخليج",
    mp3base:"https://server8.mp3quran.net/frs_a/"
  },
  {
    id:40, name:"خالد القحطاني", flag:"🇸🇦", category:"gulf", categoryLabel:"الخليج",
    mp3base:"https://server10.mp3quran.net/qht/"
  },
  {
    id:41, name:"نبيل الرفاعي", flag:"🇰🇼", category:"gulf", categoryLabel:"الكويت",
    mp3base:"https://server9.mp3quran.net/nabil/"
  },
  {
    id:42, name:"صلاح الهاشم", flag:"🇰🇼", category:"gulf", categoryLabel:"الكويت",
    mp3base:"https://server12.mp3quran.net/salah_hashim_m/"
  },
  {
    id:43, name:"حاتم فريد الواعر", flag:"🇸🇦", category:"gulf", categoryLabel:"الخليج",
    mp3base:"https://server11.mp3quran.net/hatem/"
  },
  {
    id:44, name:"عبد الرحمن العوسي", flag:"🇸🇦", category:"gulf", categoryLabel:"الخليج",
    mp3base:"https://server6.mp3quran.net/aloosi/"
  },

  /* ──────── الشام ──────── */
  {
    id:45, name:"ياسر سلامة", flag:"🇸🇾", category:"levant", categoryLabel:"الشام",
    mp3base:"https://server12.mp3quran.net/salamah/Rewayat-Hafs-A-n-Assem/"
  },
  {
    id:46, name:"محمد صالح عالم شاه", flag:"🇵🇰", category:"levant", categoryLabel:"باكستان",
    mp3base:"https://server12.mp3quran.net/shah/"
  },
  {
    id:47, name:"موسى بلال", flag:"🇸🇾", category:"levant", categoryLabel:"الشام",
    mp3base:"https://server11.mp3quran.net/bilal/"
  },

  /* ──────── المغرب ──────── */
  {
    id:48, name:"عمر القزابري", flag:"🇲🇦", category:"maghreb", categoryLabel:"المغرب",
    mp3base:"https://server9.mp3quran.net/omar_warsh/"
  },
  {
    id:49, name:"يحيى حوا", flag:"🇲🇦", category:"maghreb", categoryLabel:"المغرب",
    mp3base:"https://server12.mp3quran.net/yahya/"
  },
  {
    id:50, name:"محمد رشاد الشريف", flag:"🇩🇿", category:"maghreb", categoryLabel:"الجزائر",
    mp3base:"https://server10.mp3quran.net/rashad/"
  },
  {
    id:51, name:"أحمد بن مصطفى العجمي", flag:"🇩🇿", category:"maghreb", categoryLabel:"الجزائر",
    mp3base:"https://server10.mp3quran.net/ajm/"
  },

  /* ──────── أفريقيا ──────── */
  {
    id:52, name:"محمود عبد الحكم", flag:"🇸🇩", category:"africa", categoryLabel:"أفريقيا",
    mp3base:"https://server16.mp3quran.net/m_abdelhakam/Rewayat-Hafs-A-n-Assem/"
  },

  /* ──────── آسيا ──────── */
  {
    id:53, name:"عبد الودود حنيف", flag:"🇵🇰", category:"asia", categoryLabel:"آسيا",
    mp3base:"https://server8.mp3quran.net/wdod/"
  },
  {
    id:54, name:"محمد عبد الكريم", flag:"🇵🇰", category:"asia", categoryLabel:"آسيا",
    mp3base:"https://server12.mp3quran.net/m_krm/"
  },

  /* ──────── آخرون ──────── */
  {
    id:55, name:"صابر عبد الحكم", flag:"🇸🇦", category:"other", categoryLabel:"آخرون",
    mp3base:"https://server12.mp3quran.net/hkm/"
  },
  {
    id:56, name:"خليفة الطنيجي", flag:"🇸🇦", category:"other", categoryLabel:"الإمارات",
    mp3base:"https://server12.mp3quran.net/tnjy/"
  },
  {
    id:57, name:"محمد عبد الحكيم سعيد", flag:"🇸🇦", category:"other", categoryLabel:"السعودية",
    mp3base:"https://server9.mp3quran.net/abdullah/Rewayat-AlDorai-A-n-Al-Kisa-ai/"
  },
  {
    id:58, name:"أكرم العلاقمي", flag:"🇸🇦", category:"other", categoryLabel:"السعودية",
    mp3base:"https://server9.mp3quran.net/akrm/"
  },

  /* ──────── الكويت ──────── */
  {
    id:59, name:"ياسر الفيلكاوي", flag:"🇰🇼", category:"gulf", categoryLabel:"الكويت",
    mp3base:"https://server6.mp3quran.net/fyl/"
  },

  /* ──────── المسجد الحرام ──────── */
  {
    id:60, name:"عبد الرحمن السديس (المجوّد)", flag:"🇸🇦", category:"haramayn", categoryLabel:"المسجد الحرام",
    mp3base:"https://server11.mp3quran.net/sds/"
  },

  /* ──────── السعودية ──────── */
  {
    id:61, name:"خالد الجليل (حفص)", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server10.mp3quran.net/jleel/"
  },
  {
    id:62, name:"صالح الصاهود", flag:"🇸🇦", category:"saudi", categoryLabel:"السعودية",
    mp3base:"https://server8.mp3quran.net/sahood/"
  },

  /* ──────── السعودية ──────── */
  {
    id:63, name:"عبد المجيد الأركاني", flag:"🇸🇦", category:"other", categoryLabel:"السعودية",
    mp3base:"https://server7.mp3quran.net/m_arkani/"
  },
];

/* Full provider catalog. The curated list above remains the offline/error fallback. */
// Conflicting labels for the same stream are not reliable country metadata.
(function () {
  var groups = new Map();
  window.RECITERS.forEach(function (reader) {
    if (!groups.has(reader.mp3base)) groups.set(reader.mp3base, []);
    groups.get(reader.mp3base).push(reader);
  });
  groups.forEach(function (readers) {
    if (new Set(readers.map(function (reader) { return reader.category + ':' + reader.categoryLabel; })).size < 2) return;
    readers.forEach(function (reader) {
      reader.category = 'unclassified';
      reader.categoryLabel = 'التصنيف قيد المراجعة';
      reader.flag = '🎙️';
    });
  });
})();
window.CURATED_RECITERS = window.RECITERS.map(function (reader) { return Object.assign({}, reader); });
function reciterIdentity(name) {
  if (window.reciterTokens) return window.reciterTokens(name).join('');
  return String(name || '').split(' — ')[0].replace(/\([^)]*\)/g, '').replace(/[\sـ\-]/g, '');
}
const RECITER_CACHE_KEY = 'reciter-provider-catalog-v1';
const RECITER_SNAPSHOT_URL = 'assets/data/reciters-snapshot.json';
const RECITER_CACHE_FRESH_MS = 24 * 60 * 60 * 1000;
const RECITER_CACHE_MAX_MS = 7 * RECITER_CACHE_FRESH_MS;
function readReciterCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(RECITER_CACHE_KEY) || 'null');
    const age = Date.now() - Number(cached?.savedAt);
    if (cached?.version === 1 && Number.isFinite(age) && age >= 0 && age <= RECITER_CACHE_MAX_MS && Array.isArray(cached.payload?.reciters) && cached.payload.reciters.length > 0) return cached;
  } catch (error) {}
  return null;
}
window.RECITERS_STATUS = 'loading';

function readerDisplayName(name) {
  return String(name || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}
function surahList(value) {
  var surahs = Array.from(new Set(String(value || '').split(',').map(Number).filter(function (n) {
    return Number.isInteger(n) && n >= 1 && n <= 114;
  }))).sort(function (a, b) { return a - b; });
  if (!surahs.length) return [];
  return surahs.length === 114 ? null : surahs;
}
window.mapMp3Reciters = function (payload) {
  var catalog = [];
  var seen = new Set();
  if (!payload || !Array.isArray(payload.reciters)) return catalog;
  payload.reciters.forEach(function (reader) {
    if (!reader || !reader.id || typeof reader.name !== 'string' || !Array.isArray(reader.moshaf)) return;
    reader.moshaf.forEach(function (moshaf) {
      var server;
      try { server = new URL(moshaf.server); } catch (error) { return; }
      if (server.protocol !== 'https:' || !server.hostname.endsWith('.mp3quran.net') || server.search || server.hash) return;
      var base = server.href.replace(/\/$/, '') + '/';
      if (seen.has(base)) return;
      var surahs = surahList(moshaf.surah_list);
      if (surahs && !surahs.length) return;
      seen.add(base);
      var name = readerDisplayName(reader.name);
      var narration = String(moshaf.name || 'تلاوة');
      var entry = {
        id: 'mp3-' + reader.id + '-' + moshaf.id,
        providerId: 'mp3quran:' + reader.id,
        source: 'mp3quran',
        mp3ReciterId: reader.id,
        mp3MoshafId: moshaf.id,
        readerName: name,
        narration: narration,
        name: name + ' — ' + narration,
        mp3base: base,
        flag: '🎙️',
        category: 'unclassified',
        categoryLabel: 'غير مصنف'
      };
      if (surahs) entry.surahs = surahs;
      catalog.push(entry);
    });
  });
  return catalog;
};
function curatedMatch(name) {
  var matches = (window.CURATED_RECITERS || []).filter(function (entry) {
    return window.sameReciter && window.sameReciter(entry.name, name);
  });
  if (!matches.length || !matches.every(function (entry) { return window.sameReciter(entry.name, matches[0].name); })) return null;
  return matches.slice().sort(function (a, b) {
    var score = function (entry) { return (entry.photo ? 2 : 0) + (entry.category && entry.category !== 'unclassified' ? 1 : 0); };
    return score(b) - score(a);
  })[0];
}
function decorateEntry(entry) {
  var meta = curatedMatch(entry.readerName || entry.name);
  if (!meta) return entry;
  var next = Object.assign({}, entry);
  if (meta.photo) next.photo = meta.photo;
  if (meta.flag) next.flag = meta.flag;
  if (meta.category) next.category = meta.category;
  if (meta.categoryLabel) next.categoryLabel = meta.categoryLabel;
  return next;
}
function matchingProviderIds(name, entries) {
  var seen = {};
  var hits = [];
  entries.forEach(function (entry) {
    if (!window.sameReciter || seen[entry.providerId] || !window.sameReciter(entry.readerName || entry.name, name)) return;
    seen[entry.providerId] = 1;
    hits.push(entry.providerId);
  });
  return hits;
}
window.mergeReciterCatalog = function (snapshotEntries, liveEntries, excluded) {
  var blocked = new Set((excluded || []).map(function (entry) { return entry.mp3ReciterId + ':' + entry.mp3MoshafId; }));
  var merged = (snapshotEntries || []).map(function (entry) { return Object.assign({}, entry); });
  var byMoshaf = new Map();
  merged.forEach(function (entry) {
    if (entry.source === 'mp3quran' && entry.mp3ReciterId && entry.mp3MoshafId) byMoshaf.set(entry.mp3ReciterId + ':' + entry.mp3MoshafId, entry);
  });
  (liveEntries || []).forEach(function (entry) {
    var key = entry.mp3ReciterId + ':' + entry.mp3MoshafId;
    if (blocked.has(key)) return;
    var existing = byMoshaf.get(key);
    if (existing) {
      existing.mp3base = entry.mp3base;
      if (entry.surahs) existing.surahs = entry.surahs.slice();
      else delete existing.surahs;
      existing.narration = entry.narration;
      existing.name = (existing.readerName || entry.readerName) + ' — ' + entry.narration;
      return;
    }
    var added = Object.assign({}, entry);
    merged.push(added);
    byMoshaf.set(entry.mp3ReciterId + ':' + entry.mp3MoshafId, added);
  });
  var mp3Entries = merged.filter(function (entry) { return entry.source === 'mp3quran'; });
  return merged.filter(function (entry) {
    return entry.source === 'mp3quran' || matchingProviderIds(entry.readerName || entry.name, mp3Entries).length !== 1;
  });
};
function publishReciters(list, status, updatedAt) {
  var decorated = list.map(decorateEntry);
  decorated.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
  window.RECITERS.splice(0, window.RECITERS.length, ...decorated);
  window.RECITERS_STATUS = status;
  window.RECITERS_UPDATED_AT = updatedAt;
  document.dispatchEvent(new Event('reciters:updated'));
}
window.loadAllReciters = async function (forceRefresh = false) {
  if (window.RECITERS_REQUEST) return window.RECITERS_REQUEST;
  window.RECITERS_STATUS = 'loading';
  window.RECITERS_REQUEST = (async function () {
    var snapshot = null;
    var snapshotFailed = false;
    var live = null;
    var liveFailed = false;
    function emit() {
      if (snapshot && live) publishReciters(window.mergeReciterCatalog(snapshot.entries, live.entries, snapshot.excluded), live.status, live.updatedAt);
      else if (snapshot) publishReciters(snapshot.entries, 'snapshot', Date.parse(snapshot.verifiedOn) || Date.now());
      else if (live && snapshotFailed) publishReciters(live.entries, live.status, live.updatedAt);
      else if (snapshotFailed && liveFailed) {
        window.RECITERS_STATUS = 'fallback';
        document.dispatchEvent(new Event('reciters:updated'));
      }
    }
    var snapshotTask = fetch(RECITER_SNAPSHOT_URL).then(function (response) {
      if (!response.ok) throw new Error('snapshot');
      return response.json();
    }).then(function (payload) {
      var ids = new Set((payload && payload.entries || []).map(function (entry) { return entry && entry.providerId; }));
      if (!payload || payload.version !== 1 || ids.size < 300) throw new Error('snapshot');
      snapshot = payload;
    }).catch(function () { snapshotFailed = true; }).then(emit);
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 15000);
    var liveTask = (async function () {
      try {
        var cached = readReciterCache();
        var payload, fromCache = false, staleCache = false;
        if (!forceRefresh && cached && Date.now() - cached.savedAt < RECITER_CACHE_FRESH_MS) {
          payload = cached.payload;
          fromCache = true;
        } else {
          try {
            var response = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar', { signal: controller.signal, cache: 'no-store' });
            if (!response.ok) throw new Error('Reciter catalog HTTP ' + response.status);
            payload = await response.json();
          } catch (error) {
            if (!cached) throw error;
            payload = cached.payload;
            fromCache = true;
            staleCache = true;
          }
        }
        var entries = window.mapMp3Reciters(payload);
        if (!entries.length) throw new Error('Empty reciter catalog');
        live = {
          entries: entries,
          status: fromCache ? (staleCache ? 'cached-stale' : 'cached') : 'ready',
          updatedAt: fromCache ? cached.savedAt : Date.now()
        };
        if (!fromCache) {
          try { localStorage.setItem(RECITER_CACHE_KEY, JSON.stringify({ version: 1, savedAt: live.updatedAt, payload: payload })); } catch (error) {}
        }
      } catch (error) {
        liveFailed = true;
      } finally {
        clearTimeout(timer);
      }
    })().then(emit);
    await Promise.all([snapshotTask, liveTask]);
    window.RECITERS_REQUEST = null;
    return window.RECITERS;
  })();
  return window.RECITERS_REQUEST;
};
window.hasReciterSurah = function (reader, number) {
  return !!reader && (!Array.isArray(reader.surahs) || reader.surahs.includes(Number(number)));
};
if (window.RECITERS_AUTOLOAD !== false) window.loadAllReciters();

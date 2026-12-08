/* ============================================================
   وحدة القرآن الكريم
   - النص والتفسير: Al Quran Cloud API (مجاني، بدون مفتاح) — https://api.alquran.cloud/v1
   - التلاوة الصوتية: بيانات القراء من mp3quran.net (assets/js/reciters-data.js) —
     مصدر مستقل تمامًا عن Al Quran Cloud، فمش متأثر بمشاكل الحظر بتاعته.
   بدون Backend: كل الطلبات بتتنادى مباشرة من متصفح المستخدم.
   ============================================================ */

const QURAN_API  = "https://api.alquran.cloud/v1";
const EDITION_TEXT   = "quran-uthmani";
const EDITION_TAFSIR = "ar.muyassar";

/* مصدر احتياطي: quranapi.pages.dev — مستضاف على بنية تحتية مختلفة تمامًا
   (Cloudflare Pages) عن api.alquran.cloud (Islamic Network)، فمش متأثر
   بنفس حظر الـ IPs. بيتفعّل تلقائيًا لو المصدر الأساسي فشل. */
const FALLBACK_API = "https://quranapi.pages.dev/api";

/* التلاوة الصوتية: بتستخدم بيانات القراء (assets/js/reciters-data.js)
   المصدر: mp3quran.net — مستقل تمامًا عن api.alquran.cloud، فمش متأثر
   بمشاكل الحظر بتاعته. */
const RECITER_PREF_KEY = "quran_reciter_id";

let SURAH_LIST_CACHE = null;
let currentSurahNum  = 0;   // track which surah is open
let currentAyah = null;
let surahRequestVersion = 0;
let currentAudio     = null;
let audioPlaying     = false;

function q(sel, root = document) { return root.querySelector(sel); }

function setStatus(msg, isError = false) {
  const box = q("#qStatus");
  if (!box) return;
  box.textContent = msg || "";
  box.style.color = isError ? "#b5432f" : "var(--muted)";
}

/* ---------- طلب مع إعادة محاولة واحدة (تعامل مع انقطاع مؤقت) ---------- */
async function fetchWithRetry(url, retries = 1, delayMs = 1200) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } catch (err) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, delayMs));
      return fetchWithRetry(url, retries - 1, delayMs);
    }
    throw err;
  }
}

/* رسالة الخطأ الموحّدة — توضّح السبب الأرجح (حظر بعض مزوّدي الإنترنت لخادم
   Al Quran Cloud نتيجة هجمات DDoS متكررة عليه منذ سبتمبر 2025) وتوفّر رابط
   بديل مباشر بدل ما يفضل المستخدم تايه قدام رسالة عامة. */
function apiFailureHTML(extraNote = "") {
  return `
    <p class="qa-loading" style="color:#b5432f; line-height:1.8;">
      تعذّر الوصول لخادم القرآن الكريم، حتى عبر المصدر الاحتياطي.
      ${extraNote}
      <br>السبب الأغلب: بعض مزوّدي الإنترنت في المنطقة بيكونوا محظورين مؤقتًا
      من عند الخادم نفسه بسبب هجمات إلكترونية متكررة عليه، مش عطل في الصفحة.
      <br>جرّب تاني بعد شوية، أو من شبكة/VPN مختلف، أو استخدم الرابط المباشر:
      <a href="https://alquran.cloud/quran" target="_blank" rel="noopener noreferrer">alquran.cloud/quran ←</a>
    </p>`;
}

function fallbackNotice() {
  return `<p style="font-size:12px;color:var(--muted);margin:6px 0 14px;">
    ⚡ تعذّر الوصول للمصدر الأساسي، فبيتم عرض النص من مصدر احتياطي (بدون تفسير الميسّر مؤقتًا).
  </p>`;
}

/* ---------- مصدر احتياطي: quranapi.pages.dev ---------- */
async function loadSurahListFallback() {
  const res = await fetchWithRetry(`${FALLBACK_API}/surah.json`, 0);
  const data = await res.json();
  return data.map((s, i) => ({
    number: i + 1,
    name: s.surahNameArabicLong || s.surahNameArabic,
    englishName: s.surahName,
    englishNameTranslation: s.surahNameTranslation,
    numberOfAyahs: s.totalAyah,
    revelationType: s.revelationPlace === "Mecca" ? "Meccan" : "Medinan"
  }));
}

async function openSurahFallback(number) {
  const res  = await fetchWithRetry(`${FALLBACK_API}/${number}.json`, 0);
  const data = await res.json();
  const arabicArr = data.arabic1 || data.arabic2 || [];
  return {
    name: data.surahNameArabicLong || data.surahNameArabic,
    ayahs: arabicArr.map((text, i) => ({ numberInSurah: i + 1, text })),
    tafsirAvailable: false
  };
}

/* ---------- قائمة السور ---------- */
async function loadSurahList() {
  if (SURAH_LIST_CACHE) return SURAH_LIST_CACHE;
  setStatus("جارِ تحميل قائمة السور...");
  try {
    const res = await fetchWithRetry(`${QURAN_API}/surah`);
    const data = await res.json();
    SURAH_LIST_CACHE = data.data;
  } catch (err) {
    SURAH_LIST_CACHE = await loadSurahListFallback(); // يرمي خطأ لو فشل هو كمان
  }
  setStatus("");
  return SURAH_LIST_CACHE;
}

function renderSurahGrid(list) {
  const grid = q("#surahGrid");
  if (!grid) return;
  grid.innerHTML = list.map(s => `
    <button class="surah-card" data-surah="${s.number}">
      <span class="surah-num">${s.number}</span>
      <span class="surah-names">
        <b>${s.name}</b>
        <small>${s.englishName} · ${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · ${s.numberOfAyahs} آية</small>
      </span>
    </button>
  `).join("");
  grid.querySelectorAll(".surah-card").forEach(btn => {
    btn.addEventListener("click", () => openSurah(parseInt(btn.dataset.surah, 10)));
  });
}

/* ---------- مشغّل الصوت ---------- */
function stopAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.removeAttribute("src");
    currentAudio.load();
    currentAudio = null;
    audioPlaying = false;
  }
}

function updatePlayBtn(btn, playing) {
  if (!btn) return;
  btn.textContent = playing ? "⏸ إيقاف مؤقت" : "🔊 استماع للسورة كاملة";
}

/* ---------- اختيار القارئ ---------- */
function getReciterById(id) {
  const list = window.RECITERS || [];
  return list.find(r => String(r.id) === String(id)) || list[0] || null;
}

function populateReciterSelect(select) {
  const list = window.RECITERS || [];
  if (!select || !list.length) return;
  let saved = select.value;
  try { saved = saved || localStorage.getItem(RECITER_PREF_KEY); } catch (error) {}
  select.replaceChildren();
  list.forEach(r => {
    const option = document.createElement('option');
    option.value = r.id;
    option.textContent = (r.flag || '') + ' ' + r.name;
    option.disabled = window.hasReciterSurah && !window.hasReciterSurah(r, currentSurahNum);
    select.appendChild(option);
  });
  const available = Array.from(select.options).filter(option => !option.disabled);
  select.value = available.some(option => option.value === String(saved)) ? saved : (available[0] ? available[0].value : '');
  select.onchange = () => {
    try { localStorage.setItem(RECITER_PREF_KEY, select.value); } catch (error) {}
    stopAudio();
    updatePlayBtn(q("#btnPlaySurah"), false);
    prepareSurahAudio(currentSurahNum);
  };
}
document.addEventListener('reciters:updated', () => {
  const select = q('#reciterSelect');
  if (!select) return;
  populateReciterSelect(select);
  if (!currentAudio) return;
  const selected = (window.RECITERS || []).find(reader => String(reader.id) === String(select.value));
  const expectedUrl = selected && window.getSurahUrl ? window.getSurahUrl(selected, currentSurahNum) : '';
  if (!selected || currentAudio.dataset.reciterId !== String(selected.id) || currentAudio.getAttribute('src') !== expectedUrl) {
    stopAudio();
    updatePlayBtn(q('#btnPlaySurah'), false);
    if (selected) prepareSurahAudio(currentSurahNum);
  }
});

function addRecitationControls(audio) {
  if (!audio || audio.dataset.controlsReady) return;
  audio.dataset.controlsReady = 'true';
  audio.controls = true;
  audio.preload = 'none';
  audio.style.width = '100%';
  const toolbar = document.createElement('div');
  toolbar.className = 'recitation-toolbar';
  toolbar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;margin:10px 0';
  function action(label, callback) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mini-btn';
    button.textContent = label;
    button.addEventListener('click', callback);
    toolbar.appendChild(button);
  }
  function seekBy(seconds) {
    if (!audio.src || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + seconds));
  }
  action('رجوع 10 ثوانٍ', () => seekBy(-10));
  action('تقديم 10 ثوانٍ', () => seekBy(10));
  action('إيقاف والعودة للبداية', () => {
    audio.pause();
    if (audio.readyState > 0) audio.currentTime = 0;
  });
  const speedLabel = document.createElement('label');
  speedLabel.textContent = 'سرعة التلاوة ';
  const speed = document.createElement('select');
  speed.setAttribute('aria-label', 'سرعة التلاوة');
  [0.75, 1, 1.25, 1.5, 2].forEach(rate => {
    const option = document.createElement('option');
    option.value = rate;
    option.textContent = rate + '×';
    option.selected = rate === 1;
    speed.appendChild(option);
  });
  speed.addEventListener('change', () => { audio.playbackRate = Number(speed.value); });
  speedLabel.appendChild(speed);
  toolbar.appendChild(speedLabel);
  audio.insertAdjacentElement('afterend', toolbar);
  audio.addEventListener('play', () => {
    document.querySelectorAll('#surahAudio, #inlineAudio').forEach(other => {
      if (other !== audio) other.pause();
    });
  });
}

function prepareSurahAudio(num) {
  const audio = q('#surahAudio');
  const select = q('#reciterSelect');
  const reciter = getReciterById(select ? select.value : null);
  if (!audio || !reciter || (select && !select.value) || !window.getSurahUrl ||
      (window.hasReciterSurah && !window.hasReciterSurah(reciter, num))) return null;
  currentAudio = audio;
  addRecitationControls(audio);
  audio.dataset.reciterId = String(reciter.id);
  audio.src = window.getSurahUrl(reciter, num);
  audio.setAttribute('aria-label', 'تلاوة السورة بصوت ' + reciter.name);
  audio.onplay = () => { audioPlaying = true; updatePlayBtn(q('#btnPlaySurah'), true); setStatus(''); };
  audio.onpause = () => { audioPlaying = false; updatePlayBtn(q('#btnPlaySurah'), false); };
  audio.onended = audio.onpause;
  audio.onerror = () => {
    audioPlaying = false;
    updatePlayBtn(q('#btnPlaySurah'), false);
    setStatus('تعذّر تشغيل التلاوة؛ جرّب قارئًا آخر أو أعد المحاولة.', true);
  };
  return audio;
}

function playSurahAudio(num) {
  const audio = currentAudio || prepareSurahAudio(num);
  if (!audio) { setStatus('التلاوة غير متوفرة لهذا الاختيار.', true); return; }
  if (!audio.paused) { audio.pause(); return; }
  audio.play().catch(() => {
    audioPlaying = false;
    updatePlayBtn(q('#btnPlaySurah'), false);
    setStatus('تعذّر بدء التشغيل؛ استخدم المشغّل أو اختر قارئًا آخر.', true);
  });
}
document.addEventListener('DOMContentLoaded', () => addRecitationControls(q('#inlineAudio')));

/* ---------- البسملة ----------
   نص quran-uthmani من Al Quran Cloud بيدمج البسملة في أول آية من كل سورة
   (ما عدا الفاتحة اللي البسملة فيها آية ١، والتوبة اللي مفيهاش بسملة).
   بنشيلها من نص الآية ١ ونعرضها كعنوان منفصل فوق السورة. */
const BASMALA_WORDS = ["بسم", "الله", "الرحمن", "الرحيم"];
function normArabicWord(w) {
  return String(w || "").replace(/\u0671/g, "\u0627").replace(/[^\u0621-\u064A]/g, "");
}
function stripBasmala(text, surahNumber) {
  if (surahNumber === 1 || surahNumber === 9 || !text) return text;
  const words = String(text).trim().split(/\s+/);
  if (words.length <= 4) return text;
  for (let i = 0; i < 4; i++) {
    if (normArabicWord(words[i]) !== BASMALA_WORDS[i]) return text;
  }
  return words.slice(4).join(" ");
}

/* ---------- روابط القراءة المباشرة ---------- */
function boundedInteger(value, max) {
  const raw = String(value ?? "");
  return /^[1-9][0-9]{0,2}$/.test(raw) && Number(raw) <= max ? Number(raw) : null;
}

function readQuranAddress() {
  const query = new URLSearchParams(location.search);
  return { surah: boundedInteger(query.get("surah"), 114), ayah: boundedInteger(query.get("ayah"), 286) };
}

function setQuranAddress(surah, ayah) {
  const url = new URL(location.href);
  for (const [key, value] of [["surah", surah], ["ayah", ayah]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== location.href) history.pushState(null, "", url);
}

function markAyah(number, move = false) {
  const active = q("#surahReader .ayah-block[aria-current]");
  if (active) active.removeAttribute("aria-current");
  const target = number ? document.getElementById("q-ayah-" + number) : null;
  const notice = q("#ayahLinkNotice");
  if (notice) notice.textContent = number && !target
    ? "رقم الآية غير موجود في هذه السورة؛ تُعرض السورة من بدايتها." : "";
  if (target) target.setAttribute("aria-current", "location");
  if (move) {
    const destination = target || q("#surahReader h2");
    if (destination && destination.getClientRects().length) {
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: "start" });
    }
  }
}

async function copyQuranLink(button, surah, ayah) {
  const status = button.nextElementSibling;
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("surah", surah);
  if (ayah) url.searchParams.set("ayah", ayah);
  currentAyah = ayah;
  setQuranAddress(surah, ayah);
  markAyah(ayah);
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = "تم نسخ الرابط.";
  } catch {
    status.textContent = "لم يُنسخ تلقائيًا. يمكنك نسخه من شريط العنوان.";
  }
}

function showSurahList(updateAddress = true) {
  ++surahRequestVersion;
  stopAudio();
  currentSurahNum = 0;
  currentAyah = null;
  const reader = q("#surahReader");
  reader.style.display = "none";
  reader.replaceChildren();
  q("#surahBrowser").style.display = "block";
  if (updateAddress) {
    setQuranAddress(null, null);
    const first = q("#surahGrid .surah-card");
    if (first) first.focus({ preventScroll: true });
    q("#surahBrowser").scrollIntoView({ block: "start" });
  }
}

/* ---------- فتح سورة ---------- */
async function openSurah(number, ayah = null, updateAddress = true) {
  const reader  = q("#surahReader");
  const browser = q("#surahBrowser");
  if (!reader || !browser) return;

  if (updateAddress) setQuranAddress(number, ayah);
  if (currentSurahNum === number && q("#ayahLinkNotice", reader)) {
    currentAyah = ayah;
    markAyah(ayah, true);
    return;
  }
  const version = ++surahRequestVersion;
  stopAudio();
  currentSurahNum = number;
  currentAyah = ayah;

  browser.style.display = "none";
  reader.style.display  = "block";
  reader.innerHTML = `<p class="qa-loading">جارِ تحميل السورة ${number}...</p>`;
  if (!ayah && reader.getClientRects().length) reader.scrollIntoView({ block: "start" });

  try {
    let meta, tafsirEd, hasTafsir;
    try {
      const res = await fetchWithRetry(`${QURAN_API}/surah/${number}/editions/${EDITION_TEXT},${EDITION_TAFSIR}`);
      const data = await res.json();
      [meta, tafsirEd] = data.data;
      hasTafsir = true;
    } catch (primaryErr) {
      if (version !== surahRequestVersion) return;
      const list = SURAH_LIST_CACHE || [];
      const fb = await openSurahFallback(number); // يرمي خطأ لو فشل هو كمان → يوديك لل catch الخارجي
      meta = { name: fb.name, englishName: list[number - 1] ? list[number - 1].englishName : "",
                revelationType: list[number - 1] ? list[number - 1].revelationType : "Meccan",
                numberOfAyahs: fb.ayahs.length, ayahs: fb.ayahs.map(a => ({ ...a, number: null })) };
      tafsirEd = { ayahs: [] };
      hasTafsir = false;
    }

    if (version !== surahRequestVersion) return;
    const list = SURAH_LIST_CACHE || [];
    const prevNum = number > 1   ? number - 1 : null;
    const nextNum = number < 114 ? number + 1 : null;
    const prevName = prevNum && list[prevNum - 1] ? list[prevNum - 1].name : "سورة " + prevNum;
    const nextName = nextNum && list[nextNum - 1] ? list[nextNum - 1].name : "سورة " + nextNum;

    let html = `
      ${hasTafsir ? "" : fallbackNotice()}
      <div class="reader-head">
        <div style="display:flex; align-items:center; justify-content:center; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
          <button class="btn-back" id="btnBackToList">→ رجوع لكل السور</button>
          ${nextNum ? `<button class="btn-nav" id="btnNext" data-to="${nextNum}">التالية: ${nextName} ←</button>` : ''}
          ${prevNum ? `<button class="btn-nav" id="btnPrev" data-to="${prevNum}">→ السابقة: ${prevName}</button>` : ''}
        </div>
        <h2 tabindex="-1">سورة ${meta.name.replace('سُورَةُ ', '')}</h2>
        <p id="ayahLinkNotice" role="status"></p>
        <div class="quran-link-controls">
          <button type="button" class="mini-btn" data-copy-quran-link="surah">نسخ رابط السورة</button>
          <span class="quran-link-feedback" role="status"></span>
        </div>
        <p class="reader-sub">${meta.englishName} · ${meta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · ${meta.numberOfAyahs} آية</p>
        <div class="reciter-picker">
          <select id="reciterSelect" aria-label="اختر القارئ"></select>
          <button class="btn-calc" id="btnPlaySurah">🔊 استماع للسورة كاملة</button>
        </div>
      </div>
      <div style="max-width:720px;margin:0 auto 24px;"><audio id="surahAudio" controls preload="none" style="width:100%;" aria-label="مشغل تلاوة السورة"></audio></div>
      <div class="ayah-list">
    `;

    if (meta.ayahs && meta.ayahs[0]) {
      meta.ayahs[0] = { ...meta.ayahs[0], text: stripBasmala(meta.ayahs[0].text, number) };
    }
    if (number !== 1 && number !== 9) {
      html += `<div class="ayah-basmala" style="text-align:center;font-family:'Amiri Quran','Amiri',serif;font-size:1.6em;margin:6px 0 18px;color:var(--teal-deep,inherit)">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>`;
    }

    meta.ayahs.forEach((ayah, i) => {
      const verseNumber = boundedInteger(ayah.numberInSurah, 286);
      const tafsirText = hasTafsir && tafsirEd.ayahs[i] ? tafsirEd.ayahs[i].text : "";
      html += `
        <div class="ayah-block"${verseNumber ? ` id="q-ayah-${verseNumber}" tabindex="-1" aria-label="الآية ${verseNumber}"` : ""}>
          <div class="ayah-text">
            ${ayah.text}
            <span class="ayah-badge">﴿${ayah.numberInSurah}﴾</span>
          </div>
          <div class="ayah-actions">
            ${hasTafsir ? `<button class="mini-btn" data-tafsir-toggle="${i}">📖 التفسير الميسّر</button>` : ""}
            ${verseNumber ? `<button type="button" class="mini-btn" data-copy-quran-link="${verseNumber}" aria-label="نسخ رابط الآية ${verseNumber}">نسخ رابط الآية</button>
            <span class="quran-link-feedback" role="status"></span>` : ""}
          </div>
          ${hasTafsir ? `<div class="ayah-tafsir" id="tafsir-${i}" style="display:none;">${tafsirText}</div>` : ""}
        </div>
      `;
    });
    html += `</div>`;
    reader.innerHTML = html;

    q("#btnBackToList").addEventListener("click", () => showSurahList());
    reader.querySelectorAll("[data-copy-quran-link]").forEach(button => {
      button.addEventListener("click", () => copyQuranLink(button, number, boundedInteger(button.dataset.copyQuranLink, 286)));
    });
    markAyah(ayah, Boolean(ayah) || updateAddress);

    // Prev / Next
    [q("#btnPrev"), q("#btnNext")].forEach(btn => {
      if (btn) btn.addEventListener("click", () => openSurah(parseInt(btn.dataset.to, 10)));
    });

    // القارئ + تشغيل السورة
    populateReciterSelect(q("#reciterSelect"));
    q("#btnPlaySurah").addEventListener("click", () => playSurahAudio(number));
    prepareSurahAudio(number);

    // Tafsir toggle
    reader.querySelectorAll("[data-tafsir-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const box = q(`#tafsir-${btn.dataset.tafsirToggle}`);
        if (box) box.style.display = box.style.display === "none" ? "block" : "none";
      });
    });

  } catch (err) {
    if (version !== surahRequestVersion) return;
    reader.innerHTML = `
      ${apiFailureHTML(`(السورة ${number})`)}
      <button class="btn-back" id="btnBackErr">→ رجوع</button>`;
    q("#btnBackErr").addEventListener("click", () => showSurahList());
  }
}

/* ---------- CSS للأزرار الجديدة (مضاف ديناميكيًا) ---------- */
(function injectCSS() {
  const style = document.createElement("style");
  style.textContent = `
    .btn-nav{
      background:var(--teal-soft); color:var(--teal-deep); border:1px solid var(--line);
      font-family:'Cairo'; font-weight:700; font-size:13px;
      padding:8px 16px; border-radius:20px; cursor:pointer; transition:background .2s;
    }
    .btn-nav:hover{background:var(--teal); color:#fff;}
  `;
  document.head.appendChild(style);
})();

/* ---------- البحث في القرآن ---------- */
let searchDebounce = null;
let searchRequestVersion = 0;
async function searchQuran(keyword) {
  const version = ++searchRequestVersion;
  const resultsBox = q("#qSearchResults");
  if (!resultsBox) return;
  function message(text) {
    const paragraph = document.createElement('p');
    paragraph.className = 'qa-loading';
    paragraph.textContent = text;
    resultsBox.replaceChildren(paragraph);
  }
  if (!keyword || keyword.trim().length < 2) { resultsBox.replaceChildren(); return; }
  message('جارِ البحث...');
  try {
    const response = await fetch(QURAN_API + '/search/' + encodeURIComponent(keyword.trim()) + '/all/' + EDITION_TEXT);
    if (!response.ok) throw new Error('Search request failed');
    const data = await response.json();
    if (version !== searchRequestVersion) return;
    const matches = data.code === 200 && Array.isArray(data.data?.matches) ? data.data.matches.slice(0, 20) : [];
    if (!matches.length) { message('لا توجد نتائج لـ «' + keyword + '».'); return; }
    resultsBox.replaceChildren();
    const count = document.createElement('p');
    count.className = 'qa-count';
    count.textContent = String(data.data.count) + ' نتيجة (المعروض أول ' + matches.length + ')';
    resultsBox.appendChild(count);
    matches.forEach(match => {
      const surah = Number(match.surah?.number);
      if (!Number.isInteger(surah) || surah < 1 || surah > 114) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'search-hit';
      button.style.cssText = 'width:100%;text-align:right;color:var(--text);font-family:inherit';
      const label = document.createElement('span');
      label.className = 'ayah-badge';
      label.textContent = 'سورة ' + String(match.surah.name) + ' ﴿' + String(match.numberInSurah) + '﴾';
      const verse = document.createElement('p');
      verse.textContent = String(match.text || '');
      button.append(label, verse);
      button.addEventListener('click', () => openSurah(surah, boundedInteger(match.numberInSurah, 286)));
      resultsBox.appendChild(button);
    });
  } catch (error) {
    if (version === searchRequestVersion) message('تعذّر البحث الآن، حاول مرة أخرى.');
  }
}

/* ---------- بدء التشغيل ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  if (!q("#surahGrid")) return;

  function restoreAddress() {
    const { surah, ayah } = readQuranAddress();
    if (!surah) {
      if (currentSurahNum) showSurahList(false);
    } else if (surah !== currentSurahNum || ayah !== currentAyah) {
      openSurah(surah, ayah, false);
    }
  }

  window.addEventListener("popstate", restoreAddress);
  restoreAddress();
  try {
    const list = await loadSurahList();
    renderSurahGrid(list);
  } catch (err) {
    const grid = q("#surahGrid");
    if (grid) grid.innerHTML = apiFailureHTML();
    setStatus("");
  }

  const searchInput = q("#qSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", e => {
      ++searchRequestVersion;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => searchQuran(e.target.value), 450);
    });
  }
});

const CACHE_PREFIX = 'islamic-libraries-';
const CACHE_NAME = CACHE_PREFIX + 'v6';
const CORE_ASSETS = [
  './',
  './index.html',
  './books.html',
  './quran.html',
  './tools.html',
  './assets/css/style.css',
  './assets/js/main.js',
  './assets/js/search-data.js',
  './assets/js/search-catalog.js',
  './assets/js/topics.js',
  './assets/js/quran.js',
  './assets/js/reciter-identity.js',
  './assets/js/reciters-data.js',
  './assets/data/reciters-snapshot.json',
  './assets/js/theme-init.js',
  './assets/icons/app-icon.svg',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)),
    )),
  );
  self.clients.claim();
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const home = new URL('./', self.location.href).href;
      return new Response(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>الصفحة غير متاحة دون اتصال</title></head>' +
        '<body style="font-family:system-ui;background:#17211e;color:#d6deda;padding:32px;line-height:2;max-width:640px;margin:auto"><main><h1>الصفحة غير محفوظة على جهازك</h1><p>تعذّر الاتصال بالإنترنت. أعد تحميل الصفحة بعد عودة الاتصال، أو ارجع للرئيسية المحفوظة.</p><p>التلاوات ونصوص القرآن والمحتوى الخارجي تحتاج اتصالًا ما لم تكن محفوظة مسبقًا.</p><a style="color:#d0b27b" href="' + home + '">العودة للرئيسية</a></main></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
      );
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const cachePreferred = request.destination === 'image' || request.destination === 'font';
  event.respondWith(cachePreferred ? cacheFirst(request) : networkFirst(request));
});
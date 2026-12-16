/* مختبري ريحانة المدينة — service worker
   الهدف: أي تحديث يوصل لكل الأجهزة أول ما يفتحوا التطبيق، بدون إعادة تثبيت. */
const CACHE = 'rh-testers-v3';
const ASSETS = ['./manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;

  // نسخة التطبيق وملف الإصدار: دايماً من الشبكة، ما يتخزنوش أبداً
  if (u.pathname.endsWith('/version.json') || u.pathname.endsWith('/sw.js')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }

  const isPage = e.request.mode === 'navigate' || /\.html$/.test(u.pathname) || u.pathname.endsWith('/');
  if (isPage) {
    // الشبكة الأول: لو النت موجود بيجيب آخر نسخة، ولو مقطوع بيرجع للنسخة المحفوظة
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return res; })
        .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

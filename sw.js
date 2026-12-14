/* SiRapor-KO SD — Service Worker (dibangkitkan build.py)
 * - Aset statis: cache-dulu (buka instan, tetap jalan saat sinyal lemah).
 * - Navigasi: jaringan-dulu (maks. 3 dtk) → cadangan index.html dari cache.
 * - API Google Apps Script TIDAK PERNAH di-cache (data selalu dari server). */
const VERSI = 'sirapor-2.0.0-a7065c7a';
const ASET = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css?v=2.0.0-a7065c7a",
  "./js/config.js?v=2.0.0-a7065c7a",
  "./js/rapor-calc.js?v=2.0.0-a7065c7a",
  "./js/app.js?v=2.0.0-a7065c7a",
  "./js/vendor/chart.umd.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./fonts/inter-latin-400-normal.woff2",
  "./fonts/inter-latin-500-normal.woff2",
  "./fonts/inter-latin-600-normal.woff2",
  "./fonts/inter-latin-700-normal.woff2",
  "./fonts/montserrat-latin-600-normal.woff2",
  "./fonts/montserrat-latin-700-normal.woff2"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.indexOf('sirapor-') === 0 && k !== VERSI).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

function denganBatas(p, ms) { return new Promise((ok, gagal) => { const t = setTimeout(() => gagal(new Error('batas')), ms); p.then(r => { clearTimeout(t); ok(r); }, er => { clearTimeout(t); gagal(er); }); }); }

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                   // POST ke API: langsung ke jaringan
  if (url.origin !== self.location.origin) return;                    // script.google.com, Drive, dll.: tidak disentuh
  if (req.mode === 'navigate') {
    e.respondWith(denganBatas(fetch(req), 3000).then(r => {
      const salin = r.clone(); caches.open(VERSI).then(c => c.put('./index.html', salin)); return r;
    }).catch(() => caches.match('./index.html').then(r => r || fetch(req))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && r.type === 'basic') { const salin = r.clone(); caches.open(VERSI).then(c => c.put(req, salin)); }
    return r;
  })));
});

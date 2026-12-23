/* Aplikacja offline: kod i style najpierw z sieci (zawsze swieza wersja), obrazki z pamieci telefonu.
   Polaczenia z baza (Supabase) zawsze ida przez internet i nie sa zapamietywane. Zmien WERSJA przy wydaniu. */
const WERSJA = 'sip-7', RDZEN = ['./', 'index.html', 'gra.css', 'konfig.js', 'chmura.js', 'pozycje.js', 'obrazki.js', 'karty.js', 'dane.js', 'staty.js', 'silnik.js', 'bitwa.js', 'animacje.js', 'podboj.js', 'pvp.js', 'rywale.js', 'edytor.js', 'ui.js', 'manifest.webmanifest', 'ikony/ikona-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(WERSJA).then(c => c.addAll(RDZEN.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.pathname.includes('/auth/') || u.pathname.includes('/rest/')) return;
  const obraz = /\.(webp|jpg|png|woff2?)$/.test(u.pathname) || u.hostname.includes('gstatic');
  if (obraz) { e.respondWith(caches.match(r).then(z => z || fetch(r).then(o => { if (o.ok || o.type === 'opaque') { const k = o.clone(); caches.open(WERSJA).then(c => c.put(r, k)); } return o; }))); return; }
  if (u.origin !== location.origin && !u.hostname.includes('googleapis')) return;
  e.respondWith(fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })).then(o => { if (o.ok) { const k = o.clone(); caches.open(WERSJA).then(c => c.put(r, k)); } return o; }).catch(() => caches.match(r, { ignoreSearch: true })));
});

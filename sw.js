/* Aplikacja offline: kod i style najpierw z sieci (zawsze swieza wersja), obrazki z pamieci telefonu.
   Polaczenia z baza (Supabase) zawsze ida przez internet i nie sa zapamietywane. Zmien WERSJA przy wydaniu. */
const WERSJA = 'sip-10', RDZEN = ['./', 'index.html', 'gra.css', 'konfig.js', 'chmura.js', 'pozycje.js', 'obrazki.js', 'karty.js', 'dane.js', 'staty.js', 'silnik.js', 'bitwa.js', 'animacje.js', 'podboj.js', 'pvp.js', 'rywale.js', 'edytor.js', 'ui.js', 'dzwieki.js', 'dzwieki_dane.js', 'manifest.webmanifest', 'gl/budynki.js', 'gl/budynki2.js', 'gl/ikony.js', 'gl/jednostki.js', 'gl/kapitan3d.js', 'gl/karty3d.js', 'gl/kit.js', 'gl/mapy3d.js', 'gl/most.js', 'gl/napad3d.js', 'gl/postacie.js', 'gl/potwory.js', 'gl/skrzynia3d.js', 'gl/start.js', 'gl/swiat.js', 'gl/walka3d.js', 'gl/walka_aktor.js', 'gl/walka_efekty.js', 'gl/walka_przedm.js', 'gl/walka_ruchy.js', 'gl/walka_tlo.js', 'gl/wyspa3d.js', 'gl/robotnicy.js', 'ikony/ikona-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(WERSJA).then(c => c.addAll(RDZEN.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.pathname.includes('/auth/') || u.pathname.includes('/rest/')) return;
  const obraz = /\.(webp|jpg|png|woff2?)$/.test(u.pathname) || u.hostname.includes('gstatic') || u.hostname === 'cdn.jsdelivr.net'; // three.js ma wersje w adresie, wiec moze lezec w pamieci na stale
  if (obraz) { e.respondWith(caches.open(WERSJA).then(c => c.match(r)).then(z => z || fetch(u.origin === location.origin ? new Request(r, { cache: 'no-cache' }) : r).then(o => { if (o.ok || o.type === 'opaque') { const k = o.clone(); caches.open(WERSJA).then(c => c.put(r, k)); } return o; }))); return; }
  if (u.origin !== location.origin && !u.hostname.includes('googleapis')) return;
  e.respondWith(fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })).then(o => { if (o.ok) { const k = o.clone(); caches.open(WERSJA).then(c => c.put(r, k)); } return o; }).catch(() => caches.match(r, { ignoreSearch: true })));
});

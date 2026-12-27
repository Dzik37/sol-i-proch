/* Tryb edycji wyspy: osobna plansza robocza, na ktorej wszystkie budynki mozna przestawic naraz.
   Zaznacz (stuknij) i przeciagnij albo przytrzymaj i od razu ciagnij; przesuniecie po pustym rusza kamere, dwa palce przyblizaja.
   Budynki mozna odlozyc do skrzyni na dole. Nic nie zmienia sie w grze, dopoki gracz nie stuknie Zapisz. */
const EDYTOR = U => {
const { E, N, $, ik, tost, ton, D, A, S, kam, ustawK, poleK, boxB, klB, warB, sprO, stopaH, kratkaZ, wPkt, traf, NAM } = U, s = () => U.s;
let ed = null, dr = null, hold = null; // ed: stan edycji, dr: to, co wlasnie ciagniesz
const jestE = () => ed && U.ekran === 'edycja', el = id => ed.el.find(e => e.id === id), idZ = x => /^\d+$/.test(x) ? +x : x;
const wW = e => { const [n, f] = U.obrazB(e.id, e.k, e.l), P = poleK(e.k, e.x, e.y); if (n === NAM) P[2] = S.rozm(e.k)[0] < 2 ? .4 : .72; return { ...e, n, f, P }; };
const stoja = () => ed.el.filter(e => !e.out), skrz = () => ed.el.filter(e => e.out);
/* kto zajmuje kratki, bez podanych */
function mapaE(bez = new Set) { const m = Array(S.GX * S.GY).fill(null); for (const e of ed.el) { if (e.out || bez.has(e.id)) continue; const [w, h] = S.rozm(e.k); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) m[(e.y + j) * S.GX + e.x + i] = e.id; } return m; }
const wolne = (k, x, y, m) => S.wolneM({ poz: {}, ob: [] }, k, x, y, null, m);
const migawka = () => ed.el.map(e => [e.x, e.y, e.out]), zapamietaj = () => { ed.hist.push(migawka()); if (ed.hist.length > 80) ed.hist.shift(); };
const zmienione = () => JSON.stringify(migawka()) !== ed.pocz;

/* ---------- rysowanie ---------- */
function elH(e, M, kl = '') {
  const o = wW(e), a = POZ.bu[o.n]; if (!a) return ''; const z = warB(o.P) + (kl ? 1500 : 0); let h = `<i class="bud" style="${boxB(a, o.P)};z-index:${z}"><i style="${klB(o.n, o.f)}"></i></i>`;
  if (e.k === 'mur' && M) { const mur = (x, y) => { const q = M[y * S.GX + x]; return typeof q === 'number' && el(q).k === 'mur'; }; if (mur(e.x + 1, e.y)) h += `<i class="bud" style="${boxB(a, o.P)};z-index:${z - 1}"><i style="${klB(o.n, o.f + 1)}"></i></i>`; if (mur(e.x, e.y + 1)) h += `<i class="bud" style="${boxB(a, o.P)};z-index:${z + 1}"><i style="${klB(o.n, o.f + 2)}"></i></i>`; }
  return `<div class="ee ${kl}" data-e="${e.id}">${stopaH(e.k, e.x, e.y, kl ? kl.split(' ')[0] : 'st')}${h}</div>`; }
function rysuj() { const W = $('#edw'); if (!W) return; if (U.W3J()) { WYSPA3D.odswiez(); return panel(); } // w 3D budynki, kratki i niesiony budynek rysuje gl/wyspa3d.js
  const M = mapaE(); W.innerHTML = stoja().map(e => elH(e, M, ed.sel.has(e.id) ? 'wy' : '')).join(''); panel(); }
/* w czasie ciagniecia rysuja sie tylko niesione */
function rysujG() { if (U.W3J()) return WYSPA3D.odswiez(); const M = mapaE(); for (const id of ed.sel) { const q = $(`#edw [data-e="${id}"]`), h = elH(el(id), M, (dr.ok ? 'ok' : 'zle') + ' nies'); if (q) q.outerHTML = h; else $('#edw').insertAdjacentHTML('beforeend', h); } }
const klucz = e => typeof e.id === 'number' ? e.k + '|' + e.l : e.id;
const nazwa = e => typeof e.id === 'number' ? S.OBRONY[e.k].n : e.id === 'ciesle' ? 'Cieśle' : U.nk(e.id);
const mianow = e => typeof e.id === 'number' ? S.OBRONY[e.k].n : U.nazwaB(e.id);
function panel() {
  const P = $('.edp'); if (!P) return; const l = skrz(), g = new Map; for (const e of l) { const k = klucz(e); g.has(k) ? g.get(k).push(e) : g.set(k, [e]); } if (ed.wez && !g.has(ed.wez)) ed.wez = null; const z = [...ed.sel].map(el), e1 = z[0], przew = $('.edt', P)?.scrollLeft || 0;
  const obraz = e => { const o = wW(e), a = POZ.bu[o.n], k = Math.min(16, 13.5 * a[2] / a[3]); return `<i class="mb" style="width:${k}cqw;height:${k * a[3] / a[2]}cqw;${klB(o.n, o.f)}"></i>`; };
  P.innerHTML = `${e1 && !dr ? `<div class="edz"><b>${mianow(e1)}${z.length > 1 ? ` ×${z.length}` : ''}</b>${e1.k === 'mur' ? '<button class="btn sz ml" data-a="edRzad">Cały rząd</button>' : ''}${z.length > 1 ? '<button class="btn sz ml" data-a="edObr">Obróć</button>' : ''}<button class="btn sz ml" data-a="edSch">Do skrzyni</button></div>` : ''}
    ${l.length ? `<div class="edt" aria-label="Skrzynia z budynkami">${[...g].map(([k, q]) => `<button data-a="edWez" data-k="${k}" class="${ed.wez === k ? 'tu' : ''}">${obraz(q[0])}<b>${nazwa(q[0])}</b>${q.length > 1 ? `<em>${q.length}</em>` : ''}</button>`).join('')}</div>` : ''}
    <div class="edk"><button class="btn sz" data-a="edNie">Anuluj</button>${l.length ? `<button class="btn sz" data-a="edAuto">Rozstaw resztę</button>` : ''}<button class="btn" data-a="edTak" ${l.length || !zmienione() ? 'disabled' : ''}>Zapisz${l.length ? `<small>w skrzyni: ${l.length}</small>` : ''}</button></div>`;
  const t = $('.edt', P); if (t) t.scrollLeft = przew; const c = $('[data-a=edCof]'); if (c) c.disabled = !ed.hist.length; $('.edg small').textContent = podpowiedz(); }
const podpowiedz = () => ed.wez ? ed.wez.startsWith('mur|') ? 'Stukaj kratki albo ciągnij palcem, żeby stawiać mury' : 'Stuknij miejsce, w którym ma stanąć' : ed.sel.size ? 'Przeciągnij zaznaczony budynek na nowe miejsce' : 'Stuknij budynek i przeciągnij. Dwa palce przybliżają';
function start() {
  const q = s(); S.tik(q); U.bezRad(); U.ekran = 'edycja'; ed = { el: U.rzeczy().map(({ id, k, x, y, l }) => ({ id, k, x, y, l, out: false })), sel: new Set, wez: null, hist: [] }; ed.pocz = JSON.stringify(migawka()); dr = null; E.classList.remove('zaz');
  E.innerHTML = `<div class="swiat wys edy" style="background-image:url(img/wyspa2.jpg)">${U.siatH()}<div id="edw"></div></div><div class="edg"><b>Edycja wyspy</b><small></small></div>
    <div class="bok edb"><button class="bka" data-a="edCof">${ik('cofnij')}<span>Cofnij</span></button><button class="bka" data-a="edWszy">${ik('worek')}<span>Schowaj</span></button><button class="bka" data-a="edOko">${ik('oko')}<span>Widok</span></button></div><div class="edp"></div>`;
  kam.g = null; kam.z = Math.min(kam.z, .7); ustawK(); U.w3(); rysuj(); U.ostroK(); ton(420, .1, 'triangle', .07, 640); }
function wyjdz() { ed = dr = null; clearTimeout(hold); U.wyspa(false); U.ostroK(); }

/* ---------- ciagniecie ---------- */
function wezZ(e, o) { // o: element, ktory ruszy za palcem (z cala zaznaczona grupa)
  clearTimeout(hold); if (!ed.sel.has(o.id)) ed.sel = new Set([o.id]); ed.wez = null; dr = { pid: e.pointerId, st: kratkaZ(e), skad: new Map([...ed.sel].map(id => { const q = el(id); return [id, [q.x, q.y]]; })), ok: true, X: e.clientX, Y: e.clientY, przed: migawka(), ruch: 0 }; U.stopSw(); try { E.setPointerCapture(e.pointerId); } catch (x) {} rysuj(); rysujG(); $('.edp').classList.add('cel'); brzeg(); }
function przesun(e) {
  const [x, y] = kratkaZ(e); let dx = x - dr.st[0], dy = y - dr.st[1]; for (const [id, [a, b]] of dr.skad) { const [w, h] = S.rozm(el(id).k); dx = Math.max(S.OBSZ[0] - a, Math.min(S.OBSZ[2] - w - a, dx)); dy = Math.max(S.OBSZ[1] - b, Math.min(S.OBSZ[3] - h - b, dy)); }
  if (dr.dx === dx && dr.dy === dy) return; dr.dx = dx; dr.dy = dy; if (dx || dy) dr.ruch = 1; const m = mapaE(ed.sel); dr.ok = true; for (const [id, [a, b]] of dr.skad) { const q = el(id); q.x = a + dx; q.y = b + dy; if (!wolne(q.k, q.x, q.y, m)) dr.ok = false; } rysujG(); ton(dr.ok ? 520 : 240, .03, 'triangle', .04, dr.ok ? 560 : 200); }
/* palec przy krawedzi ekranu: wyspa sama sie przesuwa */
function brzeg() { const q = dr; const kr = () => { if (!dr || dr !== q) return; const r = E.getBoundingClientRect(), w = r.width, k = w * .12, vx = dr.X - r.left < k ? -1 : r.right - dr.X < k ? 1 : 0, g = $('.edp').getBoundingClientRect().top, vy = dr.Y - r.top < w * .3 ? -1 : dr.Y > g - k && dr.Y < g ? 1 : 0; if ((vx || vy) && dr.ruch) { const W = $('.wys'); kam.x += vx * 5 / (W.offsetWidth * kam.z); kam.y += vy * 5 / (W.offsetHeight * kam.z); ustawK(); przesun({ clientX: dr.X, clientY: dr.Y }); } requestAnimationFrame(kr); }; requestAnimationFrame(kr); }
const cofnijDo = m => m.forEach(([x, y, out], i) => { Object.assign(ed.el[i], { x, y, out }); });
function pusc(e) {
  const d = dr; dr = null; $('.edp').classList.remove('cel'); const nad = e && e.clientY > $('.edp').getBoundingClientRect().top + 4 && d.ruch;
  if (nad) { cofnijDo(d.przed); if (d.zeS) { rysuj(); return; } zapamietaj(); schowajZ(); return; }
  if (!d.ok) { // zamiana miejscami, jesli pod spodem stoi dokladnie jeden budynek tej samej wielkosci
    const zam = d.skad.size === 1 && !d.zeS && zamien(d); if (!zam) { cofnijDo(d.przed); D.blok(); if (e) tost('Tu się nie zmieści'); } else { ed.hist.push(d.przed); D.buduj(); } rysuj(); return; }
  if (JSON.stringify(migawka()) !== JSON.stringify(d.przed)) { ed.hist.push(d.przed); ton(160, .09, 'sine', .14, 80); } rysuj(); }
function zamien(d) { const [[id, [x0, y0]]] = d.skad, a = el(id), [w, h] = S.rozm(a.k), m = mapaE(ed.sel), kto = new Set; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const q = m[(a.y + j) * S.GX + a.x + i]; if (q !== null) kto.add(q); } if (kto.size !== 1) return false; const b = el([...kto][0]); if (S.rozm(b.k).join() !== [w, h].join()) return false; a.x = b.x; a.y = b.y; b.x = x0; b.y = y0; const bez = new Set([a.id, b.id]), M = mapaE(bez); return wolne(a.k, a.x, a.y, M) && wolne(b.k, b.x, b.y, M); }
function przerwij() { clearTimeout(hold); if (ed) ed.dol = ed.chip = null; if (mal) { if (mal.n > 2) ed.hist.push(mal.przed); else cofnijDo(mal.przed); mal = null; rysuj(); } if (!dr) return; cofnijDo(dr.przed); dr = null; $('.edp')?.classList.remove('cel'); rysuj(); }
/* w co trafil palec: zaznaczony ma pierwszenstwo i wieksze pole */
function podP(e) { const [X, Y] = wPkt(e), [x, y] = kratkaZ(e); for (const id of ed.sel) { const q = el(id), [w, h] = S.rozm(q.k); if (!q.out && x >= q.x - (w < 2 ? 1 : 0) && x < q.x + w + (w < 2 ? 1 : 0) && y >= q.y - 1 && y < q.y + h) return q; } const t = traf(stoja().map(wW), X, Y); return t && el(t.id); }
function postaw(e) { // z skrzyni na wskazana kratke
  const l = skrz().filter(q => klucz(q) === ed.wez); if (!l.length) return false; const q = l[0], [w, h] = S.rozm(q.k), [a, b] = kratkaZ(e), x = a - (w - 1 >> 1), y = b - (h - 1 >> 1); if (!wolne(q.k, x, y, mapaE())) return false; q.x = x; q.y = y; q.out = false; return true; }
let mal = null; // malowanie murow palcem
const punkt = (x, y) => ({ clientX: x, clientY: y });
/* szybki ruch palca przeskakuje kratki, wiec idziemy po calym odcinku */
function maluj(e) { const [a, b] = kratkaZ(e), [c, d] = kratkaZ(punkt(mal.x, mal.y)), n = Math.max(1, 2 * Math.max(Math.abs(a - c), Math.abs(b - d))); let ile = 0; for (let i = 1; i <= n; i++) if (postaw(punkt(mal.x + (e.clientX - mal.x) * i / n, mal.y + (e.clientY - mal.y) * i / n))) ile++; mal.x = e.clientX; mal.y = e.clientY; mal.n += ile; return ile; }
E.addEventListener('pointerdown', e => {
  if (!jestE() || dr || mal) return; const chip = e.target.closest('.edt button'); if (chip) { hold = null; ed.chip = { k: chip.dataset.k, id: e.pointerId, y: e.clientY }; return; } if (!e.target.closest('.wys')) return;
  if (ed.wez) { if (ed.wez.startsWith('mur|')) { e.stopPropagation(); mal = { id: e.pointerId, przed: migawka(), n: 0, x: e.clientX, y: e.clientY }; try { E.setPointerCapture(e.pointerId); } catch (x) {} if (postaw(e)) { mal.n++; ton(300, .05, 'triangle', .08, 200); rysuj(); } } return; }
  const o = podP(e); if (!o) return; if (ed.sel.has(o.id)) { e.stopPropagation(); wezZ(e, o); return; }
  ed.dol = [e.clientX, e.clientY]; const ev = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }; clearTimeout(hold); hold = setTimeout(() => { if (!jestE() || dr) return; try { navigator.vibrate && navigator.vibrate(12); } catch (x) {} wezZ(ev, o); }, 230);
}, true);
E.addEventListener('pointermove', e => {
  if (!jestE()) return; if (dr && e.pointerId === dr.pid) { e.stopPropagation(); dr.X = e.clientX; dr.Y = e.clientY; przesun(e); return; }
  if (mal && e.pointerId === mal.id) { e.stopPropagation(); if (maluj(e)) { ton(300, .04, 'triangle', .06, 200); rysuj(); } return; }
  const c = ed.chip; if (c && e.pointerId === c.id && c.y - e.clientY > 26) { ed.chip = null; const l = skrz().filter(q => klucz(q) === c.k), q = l[0]; if (!q) return; const przed = migawka(), [w, h] = S.rozm(q.k), [x, y] = kratkaZ(e); q.out = false; q.x = Math.max(S.OBSZ[0], Math.min(S.OBSZ[2] - w, x - (w - 1 >> 1))); q.y = Math.max(S.OBSZ[1], Math.min(S.OBSZ[3] - h, y - (h - 1 >> 1))); ed.sel = new Set([q.id]); wezZ(e, q); dr.zeS = 1; dr.przed = przed; dr.ruch = 1; dr.st = [q.x + (w - 1 >> 1), q.y + (h - 1 >> 1)]; dr.dx = null; przesun(e); return; }
  if (ed.dol && Math.hypot(e.clientX - ed.dol[0], e.clientY - ed.dol[1]) > 8) { clearTimeout(hold); ed.dol = null; } }, true);
let poCiag = 0; for (const n of ['pointerup', 'pointercancel']) E.addEventListener(n, e => {
  clearTimeout(hold); if (!jestE()) return; ed.dol = ed.chip = null; if (dr && e.pointerId === dr.pid) { e.stopPropagation(); poCiag = performance.now(); n === 'pointerup' ? pusc(e) : przerwij(); } else if (mal && e.pointerId === mal.id) { e.stopPropagation(); poCiag = performance.now(); if (mal.n) ed.hist.push(mal.przed); else if (n === 'pointerup') { D.blok(); tost('Tu nie można'); } mal = null; rysuj(); } }, true);
E.addEventListener('click', e => { if (!jestE() || performance.now() - poCiag < 120 || !e.target.closest('.wys')) return;
  if (ed.wez) { const m = migawka(); if (postaw(e)) { ed.hist.push(m); D.buduj(); } else { D.blok(); tost('Tu się nie zmieści'); } rysuj(); return; }
  const o = podP(e); ed.sel = new Set(o ? [o.id] : []); if (o) ton(520, .05, 'triangle', .05, 640); rysuj(); });
const schowajZ = () => { for (const id of ed.sel) el(id).out = true; ed.sel.clear(); ton(300, .1, 'triangle', .07, 180); rysuj(); };

Object.assign(A, {
  edCof: () => { if (!ed.hist.length) return; cofnijDo(ed.hist.pop()); for (const id of [...ed.sel]) if (el(id).out) ed.sel.delete(id); rysuj(); },
  edSch: () => { zapamietaj(); schowajZ(); },
  edWszy: e => { if (!stoja().length) return; if (!e.dataset.ok) { e.dataset.ok = 1; tost('Jeszcze raz, by schować wszystko'); setTimeout(() => { delete e.dataset.ok; }, 3000); return; } delete e.dataset.ok; zapamietaj(); ed.sel = new Set(stoja().map(q => q.id)); schowajZ(); },
  edOko: () => { const W = $('.wys'), m = E.clientWidth / W.offsetWidth; kam.z = kam.z > m * 1.15 ? m : .8; ustawK(); U.ostroK(); },
  edWez: e => { ed.wez = ed.wez === e.dataset.k ? null : e.dataset.k; ed.sel.clear(); rysuj(); },
  edRzad: () => { // caly prosty odcinek muru; drugie stukniecie wybiera drugi kierunek
    const o = el([...ed.sel][0]), M = mapaE(), jest = (x, y) => { const q = M[y * S.GX + x]; return typeof q === 'number' && el(q).k === 'mur' ? q : null; }, linia = (dx, dy) => { const l = [o.id]; for (const z of [1, -1]) for (let i = 1, q; (q = jest(o.x + dx * i * z, o.y + dy * i * z)) !== null && q !== undefined; i++) l.push(q); return l; };
    const a = linia(1, 0), b = linia(0, 1), l = a.length >= b.length ? [a, b] : [b, a], tu = ed.sel.size === l[0].length && l[0].every(i => ed.sel.has(i)); ed.sel = new Set(tu && l[1].length > 1 ? l[1] : l[0]); if (ed.sel.size < 2) tost('Ten mur stoi sam'); rysuj(); },
  edObr: () => { // obrot o cwierc kola wokol srodka grupy; czwarty wraca dokladnie na start, a gdy ciasno, szukamy miejsca obok
    const l = [...ed.sel].map(el), R = l.map(q => S.rozm(q.k)), gdzie = () => l.map(q => q.id + ':' + q.x + ',' + q.y).join(), m = mapaE(ed.sel); let o = ed.obr; if (!o || o.po !== gdzie()) { const P = l.map((q, i) => [q.x + R[i][0] / 2, q.y + R[i][1] / 2]), sr = i => (Math.min(...l.map((q, j) => [q.x, q.y][i])) + Math.max(...l.map((q, j) => [q.x, q.y][i] + R[j][i]))) / 2; o = { P, c: [sr(0), sr(1)], n: 0 }; }
    const n = (o.n + 1) % 4, prz = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) prz.push([a, b]); prz.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    const N = o.P.map(([x, y], i) => { let a = x - o.c[0], b = y - o.c[1]; for (let k = 0; k < n; k++) [a, b] = [-b, a]; return [Math.floor(o.c[0] + a - R[i][0] / 2 + .01), Math.floor(o.c[1] + b - R[i][1] / 2 + .01)]; });
    for (const [a, b] of prz) { const zaj = new Set; if (!N.every(([x, y], i) => { if (!wolne(l[i].k, x + a, y + b, m)) return false; for (let u = 0; u < R[i][0]; u++) for (let v = 0; v < R[i][1]; v++) { const k = (y + b + v) * S.GX + x + a + u; if (zaj.has(k)) return false; zaj.add(k); } return true; })) continue; zapamietaj(); l.forEach((q, i) => { q.x = N[i][0] + a; q.y = N[i][1] + b; }); ed.obr = { ...o, n, po: gdzie() }; D.buduj(); return rysuj(); }
    D.blok(); tost('Nie ma miejsca na obrót'); },
  edAuto: () => { zapamietaj(); const l = skrz().sort((a, b) => S.rozm(b.k).reduce((x, y) => x * y) - S.rozm(a.k).reduce((x, y) => x * y)); let brak = 0; for (const q of l) { const t = { poz: {}, ob: stoja().map(e => ({ i: e.id, k: e.k, x: e.x, y: e.y })) }, p = S.szukajM(t, q.k, [q.x, q.y]); if (p) { [q.x, q.y] = p; q.out = false; } else brak++; } ed.wez = null; rysuj(); brak ? tost(`Nie zmieściły się: ${brak}. Zrób trochę miejsca`) : D.buduj(); },
  edNie: e => { if (zmienione() && !e.dataset.ok) { e.dataset.ok = 1; e.textContent = 'Porzucić zmiany?'; return; } wyjdz(); },
  edTak: () => { if (skrz().length) return; const q = s(); for (const e of ed.el) if (typeof e.id === 'number') { const o = q.ob.find(o => o.i === e.id); if (o) { o.x = e.x; o.y = e.y; } } else if (q.poz[e.id]) q.poz[e.id] = [e.x, e.y]; U.zapisz(); wyjdz(); D.wygrana(); tost('Nowy układ wyspy zapisany'); U.puls(); }
});
return { start, przerwij, get ed() { return ed; }, get dr() { return dr; } };
};

/* Pojedynek kapitanow 1 na 1: te same karty i opisy co w walce z potworami, ale po drugiej stronie stoi drugi gracz.
   Caly stan to zwykly JSON (st), ktory po kazdym ruchu idzie do bazy; ruch liczy gracz, ktorego jest tura.
   API: profil(s) -> wizytowka do pojedynku; nowy(pA, pB) -> st; graj(st, kto, i), umiej(st, kto), tnij(st, kto), koniec(st, kto); licz/koszt/warunki do opisow */
(function (root) {
const S = root.S || require('./bitwa.js');
const { KARTY, RUM, DOBOR, ZALOGA_MAX } = S;
const MAX_TUR = 40, KOPIA = o => JSON.parse(JSON.stringify(o));
const los = a => a[Math.random() * a.length | 0];
const tasuj = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const inny = k => k === 'A' ? 'B' : 'A';

/* wizytowka gracza: wyglad, klasa, zycie, talia, stale bonusy (rody, talizmany) */
function profil(s, id, nick) {
  const M = S.zasady(s), kl = s.kl || 'ogn';
  return { id, nick: nick || s.im || 'Kapitan', kl, pl: s.pl || 'A', po: s.po || 'oficer', wy: s.wy || {}, im: s.im || '', lvl: s.lvl || 1, ...s.tyt && { tyt: s.tyt },
    hp: Math.round(S.maxHp(s) * 1.5), sila: (s.sila || 0) + (M.sila || 0), garda: (s.garda || 0) + (M.garda || 0), ogP: M.ogP || 0, kwP: M.kwP || 0, kuz: s.b && [0, 0, 0, 1, 1, 2, 2, 3][s.b.kuznia] || 0,
    gdy: M.gdy || [], umV: S.UMIEJ[kl] ? S.UMIEJ[kl].v[S.umPoz(s)] : 0, zalP: (M.zalP || 0) + (kl === 'her' ? (s.lvl || 1) / 8 | 0 : 0),
    talia: S.wTalii(s).map(c => ({ k: c.k, u: c.u || 0 })) };
}

function strona(p) {
  let nid = 1; const stos = tasuj(p.talia.map(c => ({ id: nid++, k: c.k, u: c.u })));
  return { p, hp: p.hp, max: p.hp, b: 0, pa: 0, un: 0, si: 0, og: 0, kw: 0, na: 0, st: 0, wy: 0, kol: 0, ogl: 0,
    en: 0, enMax: 0, ze: 0, odl: 0, tan: 0, x2: 0, zost: 0, zagrane: 0, pierwszy: true, rodT: [], rodP: [], reka: [], stos, odrz: [], zal: [], moce: [], bron: null, bronU: 0, um: 0, nid: -1, tury: 0 };
}

function nowy(pA, pB) {
  const st = { A: strona(pA), B: strona(pB), kto: Math.random() < .5 ? 'A' : 'B', tura: 0, wyg: null, ev: [], n: 0 };
  for (const k of ['A', 'B']) { const x = st[k]; if (x.p.kl === 'her') x.zal.push({ k: 'malpka', d: 2 + x.p.zalP }); }
  const drugi = inny(st.kto); dob(st[drugi], DOBOR.start + 1); zeton(st[drugi], 'moneta'); dob(st[st.kto], DOBOR.start - 1); st.A.mul = st.B.mul = 1; // kazdy moze raz wymienic karty startowe
  for (const k of ['A', 'B']) wyzwol(st, k, 'start');
  start(st, st.kto, true); return st;
}
/* wymiana reki startowej. Nowe karty ida ze spodu talii, wiec drugi gracz moze wybrac od razu, w czasie tury rywala:
   u niego (podmien) i pozniej w prawdziwym stanie (wymien) wyjda te same karty */
function podmien(x, ids) {
  const odd = x.reka.filter(c => c.id > 0 && ids.includes(c.id)), nowe = x.stos.splice(0, odd.length); x.mul = 0; x.reka = x.reka.filter(c => !odd.includes(c)); x.reka.push(...nowe); while (nowe.length < odd.length && odd.length) x.reka.push(odd.pop());
  for (const c of odd) x.stos.splice(Math.random() * (x.stos.length + 1) | 0, 0, c); return nowe.length; }
function wymien(st, kto, ids = []) { const x = st[kto]; if (st.wyg || st.kto !== kto || !x.mul) return false; const v = podmien(x, ids); if (st.tura === 1) dob(x, 1); zd(st, { t: 'wymiana', kto, v }); return true; }

/* ---------- pomocnicze ---------- */
/* migawka liczb obu stron: ekran pokazuje je krok po kroku, razem z animacja */
const PM = ['hp', 'b', 'pa', 'un', 'si', 'og', 'kw', 'na', 'st', 'wy', 'kol', 'ogl', 'x2', 'tan', 'zost', 'en', 'enMax'];
const mig = x => [...PM.map(k => x[k]), x.reka.length, x.zal.map(z => [z.k, z.d || z.b || z.h || z.pa || z.og || z.kw || 0]), x.moce.map(m => m.k), x.bron && [x.bron.k, x.bron.d, x.bron.n], x.bronU, x.um];
const odczyt = (m, p, max) => ({ ...Object.fromEntries(PM.map((k, i) => [k, m[i]])), p, max, ile: m[PM.length], zal: m[PM.length + 1], moce: m[PM.length + 2].map(k => ({ k })), bron: m[PM.length + 3] && { k: m[PM.length + 3][0], d: m[PM.length + 3][1], n: m[PM.length + 3][2] }, bronU: m[PM.length + 4], um: m[PM.length + 5] });
let zr = ''; const ZE_ZR = new Set(['cios', 'stan', 'oslona', 'lecz']); // zrodlo zdarzenia dla statystyk (staty.js)
const zd = (st, o) => st.ev.push({ ...o, ...zr && ZE_ZR.has(o.t) && { z: zr }, m: { A: mig(st.A), B: mig(st.B) } });
const zeton = (x, k, u = 0, d) => { if (x.reka.length < DOBOR.max) x.reka.push({ id: x.nid--, k, u, ...d }); };
const dob = (x, n) => { let brak = 0; while (n-- > 0 && x.reka.length < DOBOR.max) { if (x.stos.length) x.reka.push(x.stos.pop()); else brak++; } return brak; };
const koszt = (x, c) => { const k = KARTY[c.k].k; return k === 'X' ? Math.max(1, x.en) : Math.max(0, k - x.tan); };
function warunki(x, c) { const q = KARTY[c.k].war; if (!q) return []; const po = x.en - koszt(x, c);
  return Object.keys(q).filter(k => ({ ok: !x.zagrane, co: x.zagrane > 0, fi: po <= 0, de: x.hp * 2 <= x.max, do: po >= q[k][0], sy: x.rodT.includes(q[k][0]) || x.rodP.includes(q[k][0]), ta: q.ta && x.p.talia.filter(c => KARTY[c.k].r === q.ta[0][0]).length >= q.ta[0][1], ra: Object.keys(x.rz || {}).length >= q[k][0], pu: !x.stos.length })[k]); }
/* liczniki kart typu za; nowe pole, w starym stanie moze go nie byc */
const dolicz = (x, q, v) => { (x.li = x.li || {})[q] = (x.li[q] || 0) + v; }, ileZa = (x, q) => q === 'moc' ? x.moce.length : q === 'kl' ? x.kol : (x.li || {})[q] || 0;
const dodaj = (o, d) => { for (const q in d) o[q] = typeof d[q] === 'number' && typeof o[q] === 'number' ? o[q] + d[q] : d[q]; };
const mod = (x, c, d, y) => { const K = KARTY[c.k], at = K.typ === 'atak'; d += (c.k === 'nozyk' ? 0 : x.p.sila + (at ? x.p.kuz : 0)) + x.si; if (x.x2 && at) d *= 2; if (x.st) d = Math.floor(d * .75); if (x.og && y.p.kl === 'ogn') d = Math.floor(d * .85); if (y.wy) d = Math.floor(d * 1.5); return d; };
/* wartosci karty tak jak w walce z potworami (rozpisz + warunki + stany) */
function licz(st, kto, c) {
  const x = st[kto], y = st[inny(kto)], K = KARTY[c.k], R = S.rozpisz(c, x.p.kl), o = R.w;
  for (const q of warunki(x, c)) dodaj(o, Array.isArray(R.war[q]) ? R.war[q][1] : R.war[q]);
  if (o.rk2) o.d = (o.d || 0) + o.rk2[1] * x.reka.filter(q => q !== c && KARTY[q.k].r === o.rk2[0]).length; if (o.ro) { const q = ['d', 'b', 'h', 'pa'].find(q => o[q]); if (q) o[q] += o.ro[1] * ((x.rz || {})[o.ro[0]] || 0); } if (o.za) { const q = ['d', 'b', 'h', 'pa'].find(q => o[q]); if (q) o[q] += Math.floor(o.za[1] * ileZa(x, o.za[0])); } if (o.kb) o.d += o.kb * x.zagrane; if (o.zs) o.d += 0;
  if (o.tar) o.d = x.b + o.tar - 1 + (o.b ? o.b + x.p.garda : 0); if (o.pax) o.d = x.pa + (o.pa || 0); if (o.bx) o.d = y.og * o.bx; if (o.kwx) o.d = y.kw * o.kwx;
  if (o.rk) o.d = o.rk * Math.max(1, x.reka.length - 1); if (o.zx) o.d = o.zx * x.zal.length;
  if (o.d) o.d = mod(x, c, o.d, y); if (o.px && y.hp * 2 <= y.max) o.d *= 2; if (o.rz) o.rz = o.rz.map(v => mod(x, c, v, y)); if (K.k === 'X') o.n = koszt(x, c); if (o.nk) o.n = x.zagrane + 1;
  if (o.rs || o.all) { delete o.rs; delete o.all; }   // jeden przeciwnik: losowo i wszystkim to to samo
  if (o.b) o.b += x.p.garda; if (o.bo) o.b = (o.b || 0) + y.og; if (o.og) o.og += x.p.ogP; if (o.kw) o.kw += x.p.kwP; if (o.ogc) o.ogc += x.p.ogP; if (o.kwc) o.kwc += x.p.kwP;
  return o;
}

/* cios w strone kto; rodz: '' zwykly, 'og' 'kw' 'kol' 'kr' omijaja oslone */
function bij(st, kto, v, rodz = '', dod = {}) {
  const c = st[kto]; if (c.hp <= 0 || st.wyg) return 0; let x = v;
  if (!rodz && c.un) { c.un--; zd(st, { t: 'unik', kto }); return 0; }
  if (!rodz && !dod.prz) for (const q of ['b', 'pa']) { const z = Math.min(c[q], x); c[q] -= z; x -= z; }
  const przed = c.hp; c.hp = Math.max(0, c.hp - x); zd(st, { t: 'cios', kto, v: x, sur: v, rz: Math.min(x, przed), blok: x === 0 && v > 0, rodz, ...dod });
  if (rodz === '' && x > 0) wyzwol(st, kto, 'cios');
  if (c.hp <= 0) { st.wyg = inny(kto); zd(st, { t: 'pada', kto }); } return Math.min(x, przed);
}
const stan = (st, kto, q, v) => { if (!v || st[kto].hp <= 0) return; st[kto][q] += v; zd(st, { t: 'stan', kto, s: q, v }); };
const oslona = (st, kto, v, q = 'b') => { if (!v) return; st[kto][q] += v; zd(st, { t: 'oslona', kto, v, q }); };
const lecz = (st, kto, v) => { const x = st[kto], h = Math.min(v, x.max - x.hp); x.hp += h; zd(st, { t: 'lecz', kto, v: h }); if (h > 0) { dolicz(x, 'lecz', h); wyzwol(st, kto, 'lecz', 1); } };

function wyzwol(st, kto, h, gl = 0) {
  const x = st[kto]; if (gl > 2 || st.wyg) return;
  for (const [q, e, n] of x.p.gdy) if (q === h && !st.wyg) { if (n) zd(st, { t: 'slowo', kto, q: 'syn', n }); efekt(st, kto, e, { gl: gl + 1, z: '!zestaw' }); }
  for (const m of x.moce.slice()) if (m.h === h) { zd(st, { t: 'moc', kto, k: m.k }); efekt(st, kto, m.e, { gl: gl + 1, z: '@' + m.k }); }
}
function dzialaj(st, kto, od = 0) { const x = st[kto]; for (let j = od; j < x.zal.length && !st.wyg; j++) { const { k, te, ...z } = x.zal[j]; zd(st, { t: 'zaloga', kto, j, k }); efekt(st, kto, z, { zal: k }); } }
function zejdz(st, kto, j) { const x = st[kto], z = x.zal.splice(j, 1)[0]; zd(st, { t: 'schodzi', kto, k: z.k }); if (z.te) efekt(st, kto, z.te, { zal: z.k }); wyzwol(st, kto, 'schodzi', 1); }
function zaciag(st, kto, k, z, te) {
  const x = st[kto]; while (x.zal.length >= ZALOGA_MAX) zejdz(st, kto, 0); z = { ...z }; for (const q of ['d', 'b', 'h']) if (z[q]) z[q] += x.p.zalP;
  x.zal.push({ k, te, ...z }); dolicz(x, 'zal', 1); zd(st, { t: 'zaciag', kto, k }); wyzwol(st, kto, 'zaciag');
  if (!x.zgr && !st.wyg && new Set(x.zal.map(z => z.k)).size >= S.ZGRANA.ile) { x.zgr = 1; zd(st, { t: 'slowo', kto, q: 'syn', n: S.ZGRANA.n }); efekt(st, kto, S.ZGRANA.e, { z: '!zestaw' }); } }

/* jedyny interpreter efektow w pojedynku; c: karta (liczby z licz), bez niej efekt surowy (moc, zaloga, umiejetnosc) */
function efekt(st, kto, o, q = {}) { const p = zr; zr = q.z || (q.c ? q.c.k : q.zal ? '@' + q.zal : '!inne'); try { efektW(st, kto, o, q); } finally { zr = p; } }
function efektW(st, kto, o, { c = null, zal = null, gl = 0 } = {}) {
  if (st.wyg) return; const x = st[kto], ty = inny(kto), y = st[ty], surowy = !c;
  if (surowy) { o = { ...o }; if (o.og) o.og += x.p.ogP; if (o.kw) o.kw += x.p.kwP; if (o.d && !zal) o.d += x.p.sila + x.si; }
  if (o.kr) { const v = Math.min(o.kr, x.hp - 1); if (v > 0) { bij(st, kto, v, 'kr'); dolicz(x, 'krew', v); } wyzwol(st, kto, 'krew', gl); } if (o.ofi && x.zal.length) zejdz(st, kto, 0); if (o.ofa) for (let j = x.zal.length; j-- > 0 && !st.wyg;) zejdz(st, kto, 0);
  let wys = 0;
  if (o.d || o.rz) for (let j = 0; j < (o.n || 1) && !st.wyg; j++) {
    let v = o.rz ? o.rz[0] + Math.random() * (o.rz[1] - o.rz[0] + 1) | 0 : o.d; if (c && y.na) { y.na--; v += Math.min(15, v); }
    wys += bij(st, ty, v, '', { j, prz: o.prz, ...(zal ? { zal } : {}) });
    if (o.ogc) stan(st, ty, 'og', o.ogc); if (o.kwc) stan(st, ty, 'kw', o.kwc);
    if (c && y.kol && j === (o.n || 1) - 1) bij(st, kto, y.kol, 'kol'); }
  if (st.wyg) return; if (o.ssie && wys) lecz(st, kto, Math.ceil(wys / 2));
  if (o.kra && y.b) { const v = y.b; y.b = 0; zd(st, { t: 'kradnie', kto }); oslona(st, kto, v); }
  if (c && KARTY[c.k].typ === 'atak') { x.pierwszy = false; x.x2 = 0; }
  stan(st, ty, 'na', o.na); if (o.og) stan(st, ty, 'og', o.og); if (o.ogx && y.og) stan(st, ty, 'og', y.og * (o.ogx - 1)); if (o.kw) stan(st, ty, 'kw', o.kw); if (o.kwm && y.kw) stan(st, ty, 'kw', y.kw * (o.kwm - 1));
  stan(st, ty, 'st', o.st); stan(st, ty, 'wy', o.wy); if (o.ogl) stan(st, ty, 'ogl', 1); if (o.wyb && y.og) bij(st, ty, y.og, 'og'); if (st.wyg) return;
  if (o.en) { x.en += o.en; zd(st, { t: 'energia', kto, v: o.en }); } if (o.ze) { x.ze += o.ze; zd(st, { t: 'energia', kto, v: o.ze, potem: 1 }); } if (o.mx) { x.enMax = Math.min(RUM.max, x.enMax + o.mx); zd(st, { t: 'wzrost', kto }); } if (o.tn) x.tan += o.tn;
  if (o.zab && y.hp <= 0) x.en += o.zab[0];
  oslona(st, kto, o.b); if (o.ob && x.b) oslona(st, kto, x.b * (o.ob - 1)); oslona(st, kto, o.pa, 'pa'); if (o.h) lecz(st, kto, o.h);
  stan(st, kto, 'un', o.un); stan(st, kto, 'si', o.si); stan(st, kto, 'kol', o.kl); if (o.six) stan(st, kto, 'si', x.si * (o.six - 1)); if (o.klx) stan(st, kto, 'kol', x.kol * (o.klx - 1)); if (o.zost) { x.zost = 1; zd(st, { t: 'moc', kto, k: 'tytan' }); }
  if (o.cz) { x.st = x.wy = x.og = 0; zd(st, { t: 'czysto', kto }); } if (o.x2) { x.x2 = 1; zd(st, { t: 'rozkaz', kto }); }
  if (o.bron) { x.bron = { k: c ? c.k : 'noz', d: o.bron[0], n: o.bron[1] }; x.bronU = 0; zd(st, { t: 'bron', kto }); } if (o.bro) { if (x.bron) x.bron.d += o.bro; else x.bron = { k: 'noz', d: 2 + o.bro, n: 2 }; zd(st, { t: 'bron', kto }); }
  if (o.zal) zaciag(st, kto, c ? c.k : zal || 'majtek', o.zal, c ? S.rozpisz(c, x.p.kl).te : null); if (o.maj) zaciag(st, kto, 'majtek', { d: 2 }, { dr: 1 });
  if (o.zsi) { for (const z of x.zal) for (const q of ['d', 'b', 'h']) if (z[q]) z[q] += o.zsi; zd(st, { t: 'uczta', kto }); }
  for (let j = 0; j < (o.roz || 0); j++) dzialaj(st, kto); if (o.ro1) dzialaj(st, kto, Math.max(0, x.zal.length - 1)); if (st.wyg) return;
  if (o.dn) { for (let j = 0; j < o.dn; j++) zeton(x, 'nozyk'); zd(st, { t: 'noze', kto }); }
  if (o.od) { const q = tasuj(x.odrz.slice()).slice(0, o.od); x.odrz = x.odrz.filter(z => !q.includes(z)); x.stos = tasuj(x.stos.concat(q)); zd(st, { t: 'wraca', kto, v: q.length }); }
  if (o.dr) dob(x, o.dr); if (o.wz) for (const q of tasuj(x.reka.filter(q => !q.u)).slice(0, o.wz)) q.u = 1;
  if (o.ku) for (const q of x.reka.filter(q => KARTY[q.k].k !== 'X').sort((a, b) => KARTY[b.k].k - KARTY[a.k].k).slice(0, o.ku)) zeton(x, q.k, q.u);
  if (o.wyp) { const l = Object.keys(KARTY).filter(k => { const z = KARTY[k].z; return (!z || !['tok', 'tr', 'wo'].includes(z[0])) && (o.wyp === '*' || KARTY[k].r === o.wyp); }); zeton(x, los(l)); zd(st, { t: 'dobrane', kto, v: 1 }); }
}

/* ---------- tury ---------- */
function start(st, kto, pierwsza) {
  const x = st[kto]; st.kto = kto; st.tura++; x.tury++; x.um = 0; x.bronU = 0; x.rodP = x.rodT; x.rodT = []; zd(st, { t: 'tura', kto });
  if (!x.zost) x.b = x.p.kl === 'pan' ? Math.min(15, x.b >> 1) : 0;
  x.enMax = x.tury === 1 ? RUM.start : Math.min(RUM.max, x.enMax + RUM.krok); x.en = Math.max(1, x.enMax + x.odl + x.ze); x.ze = x.odl = 0; x.zagrane = 0; x.x2 = 0; x.pierwszy = true;
  if (x.kw) { bij(st, kto, x.kw, 'kw'); if (st.wyg) return; }
  if (!pierwsza || x.tury > 1) { const brak = dob(x, DOBOR.co); for (let i = 0; i < Math.min(2, brak); i++) zeton(x, 'piesc'); }
  wyzwol(st, kto, 'tura');
  if (x.ogl) { x.ogl--; zd(st, { t: 'ogluszony', kto }); koniec(st, kto, true); }
}
function koniec(st, kto, bezRuchu) {
  if (st.wyg || st.kto !== kto) return false; const x = st[kto];
  if (!bezRuchu) { x.odl = Math.min(RUM.zapas, x.en); x.en -= x.odl; }
  x.reka = x.reka.filter(c => c.k !== 'piesc' && !c.ec);
  dzialaj(st, kto); if (st.wyg) return true;
  if (x.og) { bij(st, kto, x.og, 'og'); x.og = Math.max(0, x.og - 2); if (st.wyg) return true; }
  if (x.st) x.st--; if (x.wy) x.wy--;
  if (st.tura >= MAX_TUR * 2) { const a = st.A.hp / st.A.max, b = st.B.hp / st.B.max; st.wyg = a >= b ? 'A' : 'B'; zd(st, { t: 'czas' }); return true; }
  start(st, inny(kto)); return true;
}
/* synergie jak w silnik.js: pierwsza karta rodu w turze, lancuch trzeciej karty i duet; x.rl i x.syn zyja jedna ture */
function synK(st, kto, r) { const x = st[kto]; if (!x.rl || x.rl._t !== x.tury) { x.rl = { _t: x.tury }; x.syn = {}; } const n = x.rl[r] = (x.rl[r] || 0) + 1; if (n === 1) wyzwol(st, kto, 'p:' + r);
  if (n === 3 && !st.wyg) { zd(st, { t: 'slowo', kto, q: 'syn', n: S.RODY[r].la[0] }); efekt(st, kto, S.RODY[r].la[1], { z: '!zestaw' }); }
  for (const [h] of x.p.gdy) if (h.startsWith('du:') && !x.syn[h] && h.split(':').slice(1).every(q => x.rl[q])) { x.syn[h] = 1; wyzwol(st, kto, h); } }
function graj(st, kto, i) {
  const x = st[kto]; if (st.wyg || st.kto !== kto) return false; const c = x.reka[i]; if (!c) return false; const K = KARTY[c.k], cena = koszt(x, c); if (cena > x.en) return false;
  const o = licz(st, kto, c), war = warunki(x, c), y = st[inny(kto)], okol = { x2: x.x2, wy: y.wy, na: y.na, og: y.og, kw: y.kw, b: x.b, si: x.si, st: x.st, n: x.zagrane };
  x.en -= cena; if (K.k !== 'X') x.tan = 0; x.reka.splice(i, 1); x.zagrane++; x.rodT.push(K.r); (x.rz = x.rz || {})[K.r] = (x.rz[K.r] || 0) + 1; // rz: karty rodu zagrane w tej walce, nowe pole, w starym stanie moze go nie byc
  zd(st, { t: 'karta', kto, k: c.k, u: c.u, c: okol, atak: K.typ === 'atak' || !!o.d, o: { ...o } }); for (const q of war) zd(st, { t: 'slowo', kto, q });
  efekt(st, kto, o, { c });
  if (c.k === 'nozyk') { dolicz(x, 'noz', 1); wyzwol(st, kto, 'noz'); }
  if (!st.wyg) { wyzwol(st, kto, 'karta'); wyzwol(st, kto, 'r:' + K.r); if (!K.z || K.z[0] !== 'tok') synK(st, kto, K.r); for (const h of new Set(x.p.gdy.map(q => q[0]).filter(h => h.startsWith('co:')))) if (x.zagrane % +h.slice(3) === 0) wyzwol(st, kto, h); if (K.k > 5) wyzwol(st, kto, 'droga'); if (!cena) wyzwol(st, kto, 'zero'); if (war.includes('co')) wyzwol(st, kto, 'kombo'); }
  if (o.moc) { x.moce.push({ k: c.k, h: o.moc[0], e: o.moc[1] }); zd(st, { t: 'moc', kto, k: c.k }); }
  if (o.ec && !c.ec) zeton(x, c.k, c.u, { ec: 1 }); if (o.wr && c.id > 0) x.stos.splice(Math.random() * (x.stos.length + 1) | 0, 0, c); else if (c.id > 0 && !o.ex) x.odrz.push(c);
  return true;
}
const mozeUm = (st, kto) => { const x = st[kto]; return !st.wyg && st.kto === kto && !x.um && x.en > 0 && !!S.UMIEJ[x.p.kl]; };
function umiej(st, kto) { if (!mozeUm(st, kto)) return false; const x = st[kto]; x.um = 1; x.en--; zd(st, { t: 'umie', kto, k: x.p.kl }); const e = S.UMIEJ[x.p.kl].e(x.p.umV); if (e.b) e.b += x.p.garda; efekt(st, kto, e, { z: '!um' }); if (!st.wyg) wyzwol(st, kto, 'umiej'); return true; }
const mozeBron = (st, kto) => { const x = st[kto]; return !st.wyg && st.kto === kto && !!x.bron && !x.bronU; };
function tnij(st, kto) {
  if (!mozeBron(st, kto)) return false; const x = st[kto], ty = inny(kto), y = st[ty]; x.bronU = 1; zd(st, { t: 'ciosB', kto, k: x.bron.k });
  let d = x.bron.d + x.p.sila + x.si; if (x.st) d = Math.floor(d * .75); if (y.wy) d = Math.floor(d * 1.5); if (y.na) { y.na--; d += Math.min(15, d); }
  zr = '@' + x.bron.k; bij(st, ty, d, '', { bro: 1 }); zr = ''; if (y.kol && !st.wyg) bij(st, kto, y.kol, 'kol'); if (--x.bron.n <= 0) { x.bron = null; zd(st, { t: 'peka', kto }); } if (!st.wyg) wyzwol(st, kto, 'bron'); return true; }

/* przeciwnik nie widzi cudzej reki i talii: do bazy idzie pelny stan, ale ekran pokazuje tylko liczby */
const API = { podmien, wymien, migawka: x => odczyt(mig(x), x.p, x.max), odczyt, profil, nowy, graj, koniec, umiej, tnij, mozeUm, mozeBron, licz: (st, kto, c) => licz(st, kto, c), koszt: (st, kto, c) => koszt(st[kto], c), warunki: (st, kto, c) => warunki(st[kto], c), inny, KOPIA, MAX_TUR };
if (typeof module !== 'undefined') module.exports = API; else root.PVP = API;
})(typeof window !== 'undefined' ? window : globalThis);

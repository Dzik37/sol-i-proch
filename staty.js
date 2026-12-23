/* Statystyki kart do balansowania: jeden licznik dla walk z potworami, obrony, pojedynkow i botow (testy/statystyki.js).
   Slucha zdarzen silnika. Zdarzenie niesie zrodlo z: 'karta' (wlasnie zagrana), '@karta' (dziala dalej: zaloga, moc, bron), '!cos' (umiejetnosc, zestaw).
   Ogien i krwawienie rozdzielane sa na karty, ktore je nalozyly. Telefon wysyla jedno krotkie podsumowanie po walce (tabela walki, supabase/statystyki.sql). */
(function (root) {
const klucz = (k, u) => k + (u ? '+' : '');
/* jego: czy cel zdarzenia to przeciwnik; moje: czy zdarzenie zrobila moja strona */
function Licznik(jego = e => e.kto === 'e', moje = () => true) {
  const K = {}, wers = {}, widz = new Set(); let zr = {}, akt = null;
  const q = k => K[k] = K[k] || { r: 0, g: 0, d: 0, z: 0, t: 0, b: 0, h: 0, m: 0 };
  const kto = z => { if (!z || z[0] === '!') return z || '!inne'; const k = z[0] === '@' ? z.slice(1) : z; return wers[k] || k; };
  const maly = c => { const o = {}; for (const k in c || {}) if (c[k]) o[k] = c[k]; return o; };
  const zamknij = () => { if (!akt) return; const x = q(akt.k); if (akt.d > x.m) { x.m = akt.d; x.c = akt.c; } akt = null; };
  return {
    reka(l) { for (const c of l) if (!widz.has(c.id)) { widz.add(c.id); q(klucz(c.k, c.u)).r++; } },
    ev(e) {
      if (e.t === 'karta' && moje(e)) { zamknij(); const k = klucz(e.k, e.u); wers[e.k] = k; q(k).g++; akt = { k, d: 0, c: maly(e.c) }; }
      else if (e.t === 'cios' && jego(e) && e.rodz !== 'kr') {
        const i = e.i || 0, v = e.rz !== undefined ? e.rz : e.v, udz = zr[i] && zr[i][e.rodz];
        if (!e.z && (e.rodz === 'og' || e.rodz === 'kw')) { const s = udz ? Object.values(udz).reduce((a, x) => a + x, 0) : 0; if (s) for (const k in udz) { const x = q(k); x.d += e.v * udz[k] / s; x.z += v * udz[k] / s; x.t += e.v * udz[k] / s; } else { const x = q('!inne'); x.d += e.v; x.z += v; } return; }
        const k = e.rodz === 'kl' || e.rodz === 'kol' ? '!kolce' : kto(e.z), x = q(k), sur = e.sur === undefined ? e.v : e.sur; x.d += sur; x.z += v; if (e.z && e.z[0] === '@') x.t += sur; else if (akt && akt.k === k) akt.d += sur; }
      else if (e.t === 'stan' && jego(e) && (e.s === 'og' || e.s === 'kw')) { const i = e.i || 0, a = zr[i] = zr[i] || {}, b = a[e.s] = a[e.s] || {}, k = kto(e.z); b[k] = (b[k] || 0) + e.v; }
      else if ((e.t === 'oslona' || e.t === 'lecz') && !jego(e) && e.z) q(kto(e.z))[e.t === 'lecz' ? 'h' : 'b'] += e.v;
      else if (e.t === 'fala') zr = {}; else if (e.t === 'przyzwany') delete zr[e.i];
    },
    karty() { zamknij(); const o = {}; for (const k in K) { const x = K[k], y = {}; for (const f in x) if (x[f]) y[f] = typeof x[f] === 'number' ? Math.round(x[f] * 10) / 10 : x[f]; o[k] = y; } return o; }
  };
}
/* podsumowanie jednej walki; to samo idzie do bazy i do raportu botow */
const wiersz = (sta, o) => ({ v: 1, ...o, karty: sta.karty() });

/* ---------- sumowanie wielu walk ---------- */
const pusta = () => ({ n: 0, w: 0, tur: 0, k: Object.create(null) }); // bez prototypu: nazwy kart przychodza z cudzych telefonow
const POLA = ['r', 'g', 'd', 'z', 't', 'b', 'h', 'n', 'w', 'tn', 'tw']; // n, w: walki i wygrane, gdy karta zostala zagrana; tn, tw: gdy byla w talii (to pokazuje sile karty, bo w dlugich, przegranych walkach zagrywa sie wiecej kart)
function dodaj(A, x) { // x: jedna walka
  const w = x.wyn === 'wygrana' ? 1 : 0; A.n++; A.w += w; A.tur += +x.tur || 0;
  for (const k of new Set(Array.isArray(x.talia) ? x.talia : [])) { const q = A.k[k] = A.k[k] || {}; q.tn = (q.tn || 0) + 1; q.tw = (q.tw || 0) + w; }
  for (const k in x.karty || {}) { const c = x.karty[k], q = A.k[k] = A.k[k] || {}; for (const f of POLA) if (+c[f]) q[f] = (q[f] || 0) + +c[f]; if (c.g) { q.n = (q.n || 0) + 1; q.w = (q.w || 0) + w; } if (+c.m > (q.m || 0)) { q.m = +c.m; q.c = c.c; } } return A; }
function polacz(A, B) { A.n += B.n; A.w += B.w; A.tur += B.tur; for (const k in B.k) { const c = B.k[k], q = A.k[k] = A.k[k] || {}; for (const f of POLA) if (c[f]) q[f] = (q[f] || 0) + c[f]; if (c.m > (q.m || 0)) { q.m = c.m; q.c = c.c; } } return A; }

/* ---------- wysylka z telefonu: kolejka czeka na internet ---------- */
const KOL = 'solproch_walki'; let leci = false;
const kolejka = () => { try { return JSON.parse(localStorage.getItem(KOL)) || []; } catch (e) { return []; } }, zapisz = l => { try { localStorage.setItem(KOL, JSON.stringify(l)); } catch (e) {} };
const nr = () => root.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
function wyslij(x) { const C = root.CHMURA; if (!C || !C.wlaczona || !C.id()) return; if (x) zapisz([...kolejka(), { id: nr(), dane: x }].slice(-40)); pchaj(); }
async function pchaj() {
  const C = root.CHMURA; if (leci || !C || !C.wlaczona || !C.id()) return; leci = true;
  try { for (let l; (l = kolejka()).length;) { try { await C.zapytaj('/rest/v1/walki', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(l[0]) }); } catch (e) { if (e.kod !== 409 && e.kod !== 400) break; } zapisz(kolejka().filter(q => q.id !== l[0].id)); } } catch (e) {} finally { leci = false; } }
if (root.addEventListener && root.document) { root.addEventListener('online', () => pchaj()); setTimeout(pchaj, 8000); }

const API = { Licznik, wiersz, klucz, pusta, dodaj, polacz, wyslij };
if (typeof module !== 'undefined') module.exports = API; else root.STATY = API;
})(typeof window !== 'undefined' ? window : globalThis);

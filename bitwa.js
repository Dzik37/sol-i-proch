/* Sól i Proch: armia i podbijanie wysp. Sama symulacja, bez rysowania, zeby dalo sie ja sprawdzic w node. */
'use strict';
(() => {
const S = typeof module !== 'undefined' ? require('./silnik.js') : globalThis.S, GODZ = S.GODZ, PX = 24, PY = 24;
/* ---------- zolnierze: m miejsca, k zloto, sek szkolenie, zas zasieg, co odstep atakow, pr predkosc ---------- */
const JEDN = { // b: gdzie sie szkoli, od: od ktorego poziomu
  majtek:     { n: 'Majtek', o: 'Tani i szybki. Najlepiej działa w kupie.', b: 'koszary', od: 1, m: 1, k: 10, sek: 12, hp: 62, d: 10, co: .9, zas: .8, pr: 2.3 },
  strzelec:   { n: 'Strzelec', o: 'Strzela z daleka, nawet zza muru. Krucha sztuka.', b: 'koszary', od: 1, m: 1, k: 14, sek: 15, hp: 30, d: 10, co: 1, zas: 3.7, pr: 2.2 },
  osilek:     { n: 'Osiłek', o: 'Idzie prosto na działa i zbiera kule za innych.', b: 'koszary', od: 2, m: 4, k: 55, sek: 45, hp: 470, d: 24, co: 1.4, zas: .9, pr: 1.6, cel: 'obrona', gr: .5 },
  bombiarz:   { n: 'Bombiarz', o: 'Biegnie do muru i wysadza się razem z nim.', b: 'koszary', od: 2, m: 1, k: 14, sek: 12, hp: 60, d: 85, co: 1, zas: .8, pr: 2.9, cel: 'mur' },
  medyk:      { n: 'Medyczka', o: 'Nie walczy, tylko leczy wszystkich dookoła siebie.', b: 'koszary', od: 3, m: 4, k: 70, sek: 50, hp: 150, d: 13, co: 1, zas: 3, pr: 1.9, cel: 'swoi' },
  harpunnik:  { n: 'Harpunnik', o: 'Rzuca najdalej z całej piechoty, a harpun przechodzi na wylot.', b: 'koszary', od: 4, m: 3, k: 60, sek: 40, hp: 95, d: 37, co: 1.9, zas: 5.2, pr: 1.9 },
  dobosz:     { n: 'Dobosz', o: 'Kto słyszy jego bęben, biegnie szybciej i bije o 30% mocniej.', b: 'koszary', od: 5, m: 4, k: 80, sek: 50, hp: 240, d: 30, co: 1, zas: 4.2, pr: 2, cel: 'swoi' },
  krab:       { n: 'Krab pancerny', o: 'Kule odbijają się od skorupy: pociski zadają mu połowę obrażeń.', b: 'zwierzyniec', od: 1, m: 3, k: 45, sek: 32, hp: 250, d: 19, co: 1.1, zas: .9, pr: 1.6, panc: .5, gr: .45 },
  malpa:      { n: 'Małpa', o: 'Przeskakuje mury i kradnie złoto prosto ze składów.', b: 'zwierzyniec', od: 2, m: 2, k: 28, sek: 20, hp: 112, d: 18, co: .7, zas: .8, pr: 3.1, cel: 'sklad', skok: 1 },
  papuga:     { n: 'Papuga', o: 'Lata nad murami i zrzuca bomby. Trafią ją wieże, balisty i strzelcy.', b: 'zwierzyniec', od: 3, m: 3, k: 60, sek: 40, hp: 80, d: 38, co: 1.5, zas: .5, pr: 2.8, lot: 1.3, obsz: 1.1 },
  zolw:       { n: 'Żółw z armatą', o: 'Chodząca forteca. Wolny i twardy, strzela z grzbietu do dział.', b: 'zwierzyniec', od: 4, m: 8, k: 150, sek: 95, hp: 980, d: 36, co: 2.1, zas: 4, pr: 1.05, cel: 'obrona', poc: 'kula', obsz: .8, gr: .7 },
  osmiornica: { n: 'Ośmiornica', o: 'Oplata działo mackami. Trzymane działo nie strzela.', b: 'zwierzyniec', od: 5, m: 10, k: 220, sek: 130, hp: 860, d: 58, co: 1.3, zas: 1.3, pr: 1.6, cel: 'obrona', trzyma: 1.9, gr: .7 },
  taran:      { n: 'Taran', o: 'Przebija mury prosto do Twierdzy. Gdy się rozpadnie, wybiega z niego trzech majtków.', b: 'warsztat', od: 1, m: 5, k: 75, sek: 60, hp: 540, d: 62, co: 1.5, zas: .8, pr: 1.5, cel: 'zamek', mur: 6, gr: .6, panc: .25 },
  dzialo:     { n: 'Działo polowe', o: 'Strzela dalej niż armaty. Trzymaj je za plecami innych.', b: 'warsztat', od: 2, m: 6, k: 115, sek: 75, hp: 130, d: 62, co: 2.6, zas: 7.4, pr: 1.2, poc: 'kula', obsz: .9, mur: 2, gr: .5 },
  balon:      { n: 'Balon', o: 'Leci powoli nad działa i zrzuca wielkie bomby.', b: 'warsztat', od: 3, m: 6, k: 130, sek: 80, hp: 250, d: 125, co: 2.3, zas: .5, pr: 1.15, lot: 1.7, cel: 'obrona', obsz: 1.5 },
  rakiety:    { n: 'Wyrzutnia rakiet', o: 'Zasypuje pół bazy rakietami. Z bliska jest bezbronna.', b: 'warsztat', od: 4, m: 8, k: 190, sek: 110, hp: 150, d: 30, co: 4.2, zas: 9, min: 3, pr: 1.1, obsz: 1, gr: .6 }
};
const WROG = { kosciej: { n: 'Kościotrup', hp: 55, d: 8, co: 1, zas: .8, pr: 2 }, zbir: { n: 'Zbir', hp: 45, d: 9, co: 1.2, zas: 3.4, pr: 1.7 }, pancerny: { n: 'Pancerny', hp: 150, d: 15, co: 1.2, zas: .8, pr: 1.5, panc: .5 }, herszt: { n: 'Herszt', hp: 620, d: 34, co: 1.3, zas: 1, pr: 1.8, gr: .5 } };
const SZKOLY = ['koszary', 'zwierzyniec', 'warsztat'], POJ = [0, 12, 18, 26, 34, 44], POJ2 = [0, 4, 7, 10, 14, 18], POZ_J = 1.16, pojA = s => POJ[s.b.koszary] + POJ2[s.b.zwierzyniec] + POJ2[s.b.warsztat];
const BAZA = {
  zamek: { n: 'Twierdza', r: 3, hp: 2000 }, chata: { n: 'Chata', r: 2, hp: 560 }, sklad: { n: 'Skład', r: 2, hp: 700 },
  armata: { n: 'Armata', r: 2, hp: 760, d: 14, co: 1, zas: 6, ob: 1 }, wieza: { n: 'Wieża strzelców', r: 2, hp: 640, d: 10, co: .7, zas: 6.8, ob: 1, niebo: 1 },
  mozdz: { n: 'Moździerz', r: 2, hp: 620, d: 22, co: 3.4, zas: 9, min: 2.5, ob: 1, obsz: 1.5 }, straz: { n: 'Namiot straży', r: 2, hp: 520, ob: 1 },
  balista: { n: 'Balista', o: 'Balista celuje w Twoją największą jednostkę.', r: 2, hp: 700, d: 62, co: 2.6, zas: 8.2, ob: 1, niebo: 1 }, miotacz: { n: 'Kocioł ognia', o: 'Kocioł ognia parzy całą grupę z bliska.', r: 2, hp: 900, d: 7, co: .35, zas: 3.2, ob: 1, obsz: 1.1 },
  totem: { n: 'Totem klątwy', o: 'W kręgu totemu wojsko zwalnia i słabnie.', r: 1, hp: 420, zas: 4.2, ob: 1 }, dzwon: { n: 'Dzwon alarmowy', o: 'Na dźwięk dzwonu wybiega cała straż.', r: 1, hp: 320, zas: 6 },
  proch: { n: 'Beczki prochu', r: 1, hp: 50 }, kuznia: { n: 'Kuźnia kart', o: 'Tu wróg ulepsza karty. Zburz ją, a może zabierzesz mu jedną.', r: 2, hp: 650 }, mur: { n: 'Mur', r: 1, hp: 420 }, mina: { n: 'Mina', r: 1, pul: 1 }, siec: { n: 'Sieć', r: 1, pul: 1 }
};
/* ---------- wyspy; # prostokat muru, X mina i Y siec sa ukryte, reszta w LIT ---------- */
const LIT = { Z: 'zamek', C: 'chata', S: 'sklad', A: 'armata', W: 'wieza', M: 'mozdz', N: 'straz', P: 'proch', B: 'balista', O: 'miotacz', T: 'totem', D: 'dzwon', X: 'mina', Y: 'siec' };
const WYSPY = [
  { n: 'Palmowa Łacha', o: 'Kilka chat i jedna armata. W sam raz na początek.', lv: 1, u: 'C7,8 S14,7 Z10,10 A10,15 C15,13' },
  { n: 'Krabi Cypel', o: 'Armata pilnuje jednej strony, wieża drugiej. Wybierz brzeg z głową.', lv: 1.2, u: 'S9,7 Z10,11 C6,11 C15,12 A7,15 W13,15 P12,16 X10,19' },
  { n: 'Wyspa Beczek', o: 'Dużo prochu. Jeden wybuch i pół murów leży.', lv: 1.4, u: '#7,8,15,16 Z10,11 S5,5 S14,5 C10,5 A8,14 A13,9 W8,9 P12,15 P14,13 P6,12 P17,11 N10,18 X6,17 X16,17' },
  { n: 'Zatoka Kości', o: 'Gdy podejdziesz pod dzwon, kościotrupy wybiegną ze wszystkich namiotów.', lv: 1.55, u: '#7,7,16,16 Z10,10 W8,8 A14,14 M14,8 S5,4 C11,4 C17,6 N4,11 N18,13 D9,15 A8,13 Y11,18 X5,15 X18,10' },
  { n: 'Prochowa Skała', o: 'W środku kocioł ognia i moździerz. Nie trzymaj wojska w jednej kupie.', lv: 2, u: '#6,6,17,17 Z10,9 M10,13 W7,14 W15,8 O13,13 S4,3 S18,4 C11,3 A7,7 A15,15 P9,16 P14,16 P16,11 N11,19 C3,12 X9,19 X14,19 Y19,12 T8,11' },
  { n: 'Czarna Rafa', o: 'Dwa pierścienie murów, a między nimi pułapki.', lv: 2.3, u: '#4,4,19,19 #8,8,14,14 Z10,10 A6,6 A16,16 W16,6 W6,16 M11,6 B11,16 O6,11 S2,9 S20,12 C11,1 N1,15 N20,6 T16,11 D13,13 X7,13 X15,9 Y10,15 P17,9' },
  { n: 'Kanoniersko', o: 'Sześć armat i dwa kotły ognia. Osiłki, do przodu!', lv: 2.7, u: '#5,6,18,17 Z10,10 A6,7 A16,7 A6,15 A16,15 A11,7 A11,15 O7,11 O15,11 M13,13 S3,2 S19,2 C11,2 N2,11 N20,11 X8,19 X15,19 X11,20 Y3,15 Y20,15 P10,14 P13,9' },
  { n: 'Wyspa Wdów', o: 'Wieże na każdym rogu, latającym tu ciężko.', lv: 3.1, u: '#4,5,19,18 #8,7,15,15 Z11,10 W5,6 W17,6 W5,16 W17,16 M9,8 M13,13 T9,13 B11,16 A6,11 A16,11 S11,2 S2,2 C20,3 N1,11 N21,11 N11,20 D9,11 X7,9 X16,14 Y6,14 P14,9' },
  { n: 'Zęby Rekina', o: 'Balisty polują na największe jednostki. Bez medyczek ani rusz.', lv: 3.6, u: '#3,3,20,20 #7,7,16,16 Z10,10 M8,8 M14,14 O8,13 O13,8 W4,4 W18,18 B18,4 B4,18 A11,4 A11,18 A4,11 A18,11 S8,5 S14,17 N5,8 N17,14 T14,12 D9,11 C5,14 C17,8 X1,12 X12,1 X22,11 X11,22 Y6,12 Y17,12 P13,13 P10,8' },
  { n: 'Gniazdo Korsarza', o: 'Stąd wypływają wszystkie napady. Kto to zdobędzie, rządzi morzem.', lv: 4.2, u: '#3,3,20,20 #6,6,17,17 #9,9,13,13 Z10,10 M7,7 M15,15 M15,7 O7,15 B7,11 B15,11 W11,7 W11,15 A4,4 A18,4 A4,18 A18,18 W4,11 W18,11 O11,4 O11,18 S7,4 S15,4 S8,18 C15,18 N4,8 N18,8 N4,14 N18,14 T8,10 T14,13 D14,9 X5,10 X18,10 X10,5 X13,18 Y5,13 Y18,13 P16,13 P10,16' }
];
const kl = (x, y) => y * PX + x;
function rozloz(u) { // tekst -> [{k, x, y}]; gotowa lista przechodzi bez zmian
  if (Array.isArray(u)) return u; const o = [], m = new Set; for (const q of u.split(' ')) { const v = q.slice(1).split(',').map(Number); if (q[0] !== '#') { o.push({ k: LIT[q[0]], x: v[0], y: v[1] }); continue; }
    for (let x = v[0]; x <= v[2]; x++) for (let y = v[1]; y <= v[3]; y++) if (x === v[0] || x === v[2] || y === v[1] || y === v[3]) m.add(kl(x, y)); }
  for (const c of m) o.push({ k: 'mur', x: c % PX, y: c / PX | 0 });
  if (!o.some(q => q.k === 'kuznia')) { const z = new Set(m), z2 = new Set(m); for (const q of o) { const n = BAZA[q.k].r; for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { z.add(kl(q.x + i, q.y + j)); if (i >= 0 && j >= 0 && i < n && j < n) z2.add(kl(q.x + i, q.y + j)); } } // kuznia kart stoi na kazdej wrogiej wyspie
    const L = []; for (let y = 2; y < 21; y++) for (let x = 2; x < 21; x++) L.push([Math.hypot(x - 11, y - 8), x, y]); L.sort((a, b) => a[0] - b[0]);
    for (const Z of [z, z2]) { const p = L.find(([, x, y]) => ![0, 1].some(i => [0, 1].some(j => Z.has(kl(x + i, y + j))))); if (p) { o.push({ k: 'kuznia', x: p[1], y: p[2] }); break; } } }
  return o; }
function wyspaNr(i) { return WYSPY[i] && { ...WYSPY[i], i, tlo: [1, 1, 2, 3, 2, 1, 2, 3, 1, 3][i], lup: { g: 120 + 85 * i, d: 90 + 75 * i, p: 3 + i } }; }
/* dzikie wyspy: losowane z numeru, coraz trudniejsze, bez konca */
function dzika(nr) {
  let z = nr * 7919 + 13; const r = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, R = (a, b) => a + (r() * (b - a + 1) | 0), zaj = new Set, u = [];
  const lv = 1.5 + nr * .28, daj = (q, rz, x, y) => { for (let a = 0; a < rz; a++) for (let b = 0; b < rz; b++) if (x + a > 20 || y + b > 20 || zaj.has(kl(x + a, y + b))) return false; for (let a = 0; a < rz; a++) for (let b = 0; b < rz; b++) zaj.add(kl(x + a, y + b)); u.push(q + x + ',' + y); return true; };
  const zx = R(9, 12), zy = R(9, 12); daj('Z', 3, zx, zy); const mx = 2 + (r() < .6), my = 2 + (r() < .6), m = [zx - mx, zy - my, zx + 2 + mx, zy + 2 + my]; u.unshift('#' + m.join()); for (let x = m[0]; x <= m[2]; x++) for (let y = m[1]; y <= m[3]; y++) if (x === m[0] || x === m[2] || y === m[1] || y === m[3]) zaj.add(kl(x, y));
  const spis = ['A', 'S', 'C', 'W', 'S', 'N', 'X', 'Y'], jeden = 'PXYTD'; for (let i = 0; i < Math.min(17, 2 + nr * .9); i++) spis.push('AWMNOBTDAWXPM'[R(0, 12)]);
  for (const q of spis) for (let p = 0; p < 60; p++) if (daj(q, jeden.includes(q) ? 1 : 2, R(3, 19), R(3, 19))) break;
  const a = ['Głucha', 'Mglista', 'Ruda', 'Wietrzna', 'Dzika', 'Krzywa', 'Słona', 'Nocna'], b = ['Łacha', 'Zatoka', 'Skała', 'Rafa', 'Mielizna', 'Przystań'];
  return { n: `${a[R(0, 7)]} ${b[R(0, 5)]}`, o: 'Nie ma jej na żadnej mapie. Po podbiciu pokaże się następna, trudniejsza.', lv, u: u.join(' '), i: -1, nr, tlo: 1 + nr % 3, lup: { g: Math.round(150 + 42 * nr), d: Math.round(130 + 38 * nr), p: 3 + Math.min(5, nr / 3 | 0) } }; }

/* ---------- koszary ---------- */
const poziomJ = (s, k) => s.wul[k] || 1, kolJ = (s, b) => s.kol[b] = s.kol[b] || { l: [], t: 0 }, zaj = s => S.silaA(s) + Object.values(s.kol).reduce((a, q) => a + q.l.reduce((a, k) => a + JEDN[k].m, 0), 0);
const staty = (k, l) => { const j = JEDN[k], m = POZ_J ** (l - 1); return { ...j, hp: Math.round(j.hp * m), d: Math.round(j.d * m) }; };
const czasJ = (s, k) => JEDN[k].sek * 1000 / (1 + .15 * (s.b[JEDN[k].b] - 1)), dostJ = (s, k) => s.b[JEDN[k].b] >= JEDN[k].od;
const czemuNieJ = (s, k) => !dostJ(s, k) ? `${S.BUDYNKI[JEDN[k].b].n}: poziom ${JEDN[k].od}` : zaj(s) + JEDN[k].m > pojA(s) ? 'Brak miejsca' : s.g < JEDN[k].k ? 'Za mało złota' : '';
function szkol(s, k, t = Date.now()) { if (czemuNieJ(s, k)) return false; const q = kolJ(s, JEDN[k].b); s.g -= JEDN[k].k; S.dzien(s, 'szkol', 1, t); if (!q.l.length) q.t = t; q.l.push(k); return true; }
const gotowyJ = (s, k) => { s.woj[k] = (s.woj[k] || 0) + 1; };
function wojsko(s, t) { for (const q of Object.values(s.kol)) while (q.l.length) { const c = czasJ(s, q.l[0]); if (t - q.t < c) break; q.t += c; gotowyJ(s, q.l.shift()); } }
const zostaloS = (s, b, t = Date.now()) => { const q = kolJ(s, b); return q.l.reduce((a, k) => a + czasJ(s, k), 0) - (q.l.length ? t - q.t : 0); };
const szkolPerly = (s, b, t) => Math.max(1, Math.ceil(zostaloS(s, b, t) / 120000));
function szkolSzybko(s, b, t = Date.now()) { const p = szkolPerly(s, b, t), q = kolJ(s, b); if (!q.l.length || s.p < p) return false; s.p -= p; q.l.forEach(k => gotowyJ(s, k)); q.l = []; return true; }
function cofnijJ(s, k) { const q = kolJ(s, JEDN[k].b), i = q.l.lastIndexOf(k); if (i >= 0) { q.l.splice(i, 1); s.g += JEDN[k].k; if (!i) q.t = Date.now(); return 1; } if (!s.woj[k]) return 0; s.woj[k]--; s.g += JEDN[k].k / 2 | 0; return 2; }
const kosztUJ = (s, k) => { const l = poziomJ(s, k); return l >= 7 ? null : [[80, 200, 550, 1400, 3500, 8000][l - 1] * (1 + (JEDN[k].od - 1) * .3) / 10 * 10 | 0, 0]; }; // samo zloto
const czemuNieU = (s, k) => { const c = kosztUJ(s, k); return !c ? 'max' : !dostJ(s, k) ? 'Niedostępne' : s.b[JEDN[k].b] <= poziomJ(s, k) ? `${S.BUDYNKI[JEDN[k].b].n}, poziom ${poziomJ(s, k) + 1}` : s.g < c[0] || s.p < c[1] ? 'Za mało' : ''; };
function ulepszJ(s, k) { if (czemuNieU(s, k)) return false; const c = kosztUJ(s, k); s.g -= c[0]; s.p -= c[1]; s.wul[k] = poziomJ(s, k) + 1; return true; }

/* ---------- archipelag ---------- */
const PRZERWA = 4 * GODZ, czekaW = (s, i, t = Date.now()) => s.arch[i] ? Math.max(0, s.arch[i].t + PRZERWA - t) : 0;
const dostepna = (s, i) => i === 0 || (s.arch[i - 1] || {}).g > 0;
const daninaH = s => Object.entries(s.arch).reduce((a, [i, v]) => a + (v.g > 0 ? 3 + +i + v.g : 0), 0);
const danina = (s, t = Date.now()) => Math.floor(daninaH(s) * Math.min(8, (t - s.zb.danina) / GODZ));
const ROZK = {
  salwa: { n: 'Salwa z okrętu', b: 'bateria', o: 'Pięć kul w jedno miejsce', r: 2.1 },
  rum: { n: 'Beczka rumu', b: 'tawerna', o: 'Leczy wszystkich w kręgu', r: 2.6 },
  um: { n: { ogn: 'Deszcz ognia', abd: 'Na abordaż!', pan: 'Mur tarcz', her: 'Posiłki' }, o: { ogn: 'Podpala budynki w kręgu', abd: 'Całe wojsko przyspiesza na 8 sekund', pan: 'Całe wojsko dostaje osłonę', her: 'Czterech majtków od ręki' }, r: 2.1 }
};
const ileR = (s, r) => r === 'um' ? 1 : s.b[ROZK[r].b] >= 4 ? 2 : s.b[ROZK[r].b] ? 1 : 0;

/* ---------- bitwa ---------- */
function Bitwa(s, W, los = Math.random) {
  const PX = W.PX || 24, PY = W.PY || 24, kl = (x, y) => y * PX + x;
  const w = { W, t: 0, start: false, koniec: null, LIM: W.LIM || 180, kradz: 0, pul: [], jed: [], wr: [], bud: [], poc: [], zd: [], armia: { ...s.woj }, padli: {}, szyb: 0, roz: W.dom ? { salwa: 0, rum: 0, um: 0 } : { salwa: ileR(s, 'salwa'), rum: ileR(s, 'rum'), um: 1 }, kl: s.kl || 'ogn', wer: 0, pola: {}, krag: [] };
  const mn = 1 + .42 * (W.lv - 1), siat = w.siat = Array(PX * PY).fill(null); let nid = 1;
  for (const q of rozloz(W.u)) { const B = BAZA[q.k], m = q.mn || mn; if (B.pul) { w.pul.push({ k: q.k, x: q.x + .5, y: q.y + .5, mn: m, ...q.o && { o: q.o } }); continue; } const rw = q.w || B.r, rh = q.h || B.r, b = { id: nid++, k: q.k, x: q.x, y: q.y, rw, rh, r: Math.max(rw, rh), sx: q.x + rw / 2, sy: q.y + rh / 2, hp: Math.round((q.hp || B.hp) * m), d: (B.d || 0) * m, cd: los(), ogien: 0, B, q }; b.max = b.hp; if (q.k === 'straz') b.cd = 3; if (q.k === 'zamek' && (W.lv >= 1.5 || q.bije)) { b.B = { ...B, co: 1.2, zas: 5.6, niebo: 1, ob: 1 }; b.d = 12 * m; } w.bud.push(b); for (let i = 0; i < rw; i++) for (let j = 0; j < rh; j++) siat[kl(q.x + i, q.y + j)] = b; }
  const cele = w.bud.filter(b => b.k !== 'mur' && b.k !== 'proch'), zamek = w.bud.find(b => b.k === 'zamek');
  // gdzie wolno stawiac: dalej niz 1 kratka od budynkow i z dojsciem od ktoregos brzegu
  const wolne = w.wolne = (() => { const bl = siat.map((_, c) => { const x = c % PX, y = c / PX | 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (x + i >= 0 && x + i < PX && y + j >= 0 && y + j < PY && siat[kl(x + i, y + j)]) return true; return Math.min(x, PX - 1 - x) + Math.min(y, PY - 1 - y) < 2 || !!(W.woda && W.woda[c]); }), ok = Array(PX * PY).fill(false), st = []; for (let c = 0; c < PX * PY; c++) { const x = c % PX, y = c / PX | 0; if ((!x || !y || x === PX - 1 || y === PY - 1) && !bl[c]) { ok[c] = true; st.push(c); } }
    while (st.length) { const c = st.pop(), x = c % PX, y = c / PX | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= PX || b >= PY) continue; const d = kl(a, b); if (!ok[d] && !bl[d]) { ok[d] = true; st.push(d); } } } return ok; })();
  w.mozna = (x, y) => x >= 0 && y >= 0 && x < PX && y < PY && wolne[kl(x | 0, y | 0)];
  const ood = (u, b) => b.r ? Math.hypot(Math.max(b.x - u.x, 0, u.x - b.x - b.rw), Math.max(b.y - u.y, 0, u.y - b.y - b.rh)) : Math.hypot(b.x - u.x, b.y - u.y);
  function pole(b, omijaj, mk = 7) { // odleglosc kazdej kratki od budynku b; mur kosztuje
    const kk = b.id + (omijaj ? 'w' : '') + '_' + mk, z = w.pola[kk]; if (z && z.wer === w.wer) return z.f; const f = new Float32Array(PX * PY).fill(1e9), kub = []; const wrzuc = (c, v) => { if (v < f[c] - 1e-4) { f[c] = v; const q = Math.round(v * 2); (kub[q] = kub[q] || []).push([c, v]); } };
    for (let i = 0; i < b.rw; i++) for (let j = 0; j < b.rh; j++) wrzuc(kl(b.x + i, b.y + j), 0);
    for (let q = 0; q < kub.length; q++) for (let n = 0; kub[q] && n < kub[q].length; n++) { const [c, v] = kub[q][n]; if (v > f[c] + 1e-4) continue; const x = c % PX, y = c / PX | 0, cb = siat[c];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const a = x + i, e = y + j; if (a < 0 || e < 0 || a >= PX || e >= PY) continue; const d = kl(a, e), o = siat[d]; if (o && o.k !== 'mur' && o !== b) continue; if (i && j && (siat[kl(a, y)] || siat[kl(x, e)] || o || (cb && cb !== b))) continue; wrzuc(d, v + (i && j ? 1.5 : 1) + (o && o.k === 'mur' && !omijaj ? mk : 0)); } }
    w.pola[kk] = { wer: w.wer, f }; return f; }
  const zyje = a => a.filter(q => q.hp > 0);
  const jednostka = (k, x, y) => { const j = staty(k, poziomJ(s, k)); return { id: nid++, k, x, y, hp: j.hp, max: j.hp, d: j.d, j, cd: .2 + los() * .3, jx: (los() - .5) * .5, jy: (los() - .5) * .5, os: 0, rw: 0, st: 'idz', kier: los() < .5 ? -1 : 1, tyl: 1, ud: 0, our: 0 }; };
  w.postaw = (k, x, y) => { if (w.koniec || !w.armia[k] || !w.mozna(x, y)) return false; w.start = true; w.armia[k]--; w.jed.push(jednostka(k, x, y)); w.zd.push({ t: 'skok', x, y }); return true; };
  w.rozkaz = (r, x, y) => { if (w.koniec || !w.roz[r] || !w.start) return false; const R = ROZK[r].r;
    if (r === 'salwa') { const l = s.b.bateria; for (let i = 0; i < 5; i++) { const a = i * 1.26, q = i ? .65 * R : 0; w.poc.push({ t: 'salwa', x0: 30, y0: 17, z0: 1, z1: 0, x1: x + cos(a) * q, y1: y + sin(a) * q, c: 0, cz: .9 + i * .16, d: 130 + 60 * l, obsz: 1.3, swoj: 1 }); } }
    else if (r === 'rum') w.krag.push({ t: 'rum', x, y, r: R, do: w.t + 8, h: 16 + 5 * s.b.tawerna });
    else if (w.kl === 'ogn') { w.krag.push({ t: 'ogien', x, y, r: R, do: w.t + 6, h: 45 + 12 * s.max }); w.zd.push({ t: 'ogien', x, y, r: R }); }
    else if (w.kl === 'abd') w.szyb = w.t + 8; else if (w.kl === 'pan') for (const u of zyje(w.jed)) u.os = Math.round(u.max * .45 + 12);
    else { if (!w.mozna(x, y)) return false; for (let i = 0; i < 4; i++) { const u = jednostka('majtek', x + (i % 2) * .6 - .3, y + (i >> 1) * .6 - .3); u.gosc = 1; w.jed.push(u); w.zd.push({ t: 'skok', x: u.x, y: u.y }); } }
    w.roz[r]--; w.zd.push({ t: 'rozkaz', r, x, y }); return true; };
  w.ruina = i => { const b = w.bud.find(q => q.id === i); if (b && b.hp > 0) rana(b, 1e9); };
  function rana(b, d) { if (b.hp <= 0) return; if (w.chron && w.chron(b)) { b.hp = Math.max(1, b.hp - d); b.our = w.t; return; } b.hp -= d; b.our = w.t; if (b.hp > 0) return; b.hp = 0; for (let i = 0; i < b.rw; i++) for (let j = 0; j < b.rh; j++) siat[kl(b.x + i, b.y + j)] = null; w.wer++; w.zd.push({ t: 'ruina', x: b.sx, y: b.sy, r: b.r, k: b.k }); if (b.k === 'zamek') w.padl = w.t; if (b.k === 'proch') buch(b.sx, b.sy, 2.3, 260 * mn, 1, 1); }
  function ranaU(u, d, poc) { if (u.hp <= 0) return; if (poc && u.j.panc) d *= 1 - u.j.panc; const o = Math.min(u.os || 0, d); u.os -= o; d -= o; u.hp -= d; u.our = w.t; if (u.hp <= 0) { u.hp = 0; w.zd.push({ t: 'pada', x: u.x, y: u.y, k: u.k }); if (JEDN[u.k] && !u.gosc) w.padli[u.k] = (w.padli[u.k] || 0) + 1; if (u.k === 'taran') for (let i = 0; i < 3; i++) { const q = jednostka('majtek', u.x + (i - 1) * .4, u.y + .1 * i); q.gosc = 1; w.jed.push(q); } } }
  function buch(x, y, r, d, budynki, ludzie, m = 1) { w.zd.push({ t: 'wybuch', x, y, r }); if (budynki) { for (const b of zyje(w.bud)) if (ood({ x, y }, b) < r) rana(b, d * (b.k === 'mur' ? m : 1)); for (const u of zyje(w.wr)) if (ood({ x, y }, u) < r) ranaU(u, d, 1); } if (ludzie) for (const u of zyje(w.jed)) if (!u.j.lot && ood({ x, y }, u) < r) ranaU(u, budynki ? d * .2 : d, 1); }
  const naj = (a, u, f = () => true) => { let n = null, o = 1e9; for (const q of a) { if (q.hp <= 0 || !f(q)) continue; const d = ood(u, q); if (d < o) { o = d; n = q; } } return n; };
  const idz = (u, x, y, v) => { const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy); if (d < .01) return; const q = Math.min(d, v); u.x += dx / d * q; u.y += dy / d * q; u.rw += q; const a = W.dom ? dx : dx - dy, b = W.dom ? dy : dx + dy; if (Math.abs(a) > .05 * q) u.kier = a < 0 ? -1 : 1; if (Math.abs(b) > .3 * Math.abs(a) || Math.abs(a) < .05 * q) u.tyl = b < 0 ? 1 : 0; }; // na wlasnej wyspie kamera patrzy prosto, gdzie indziej ukosnie
  const patrz = (u, c) => { const x = c.r ? c.sx : c.x, y = c.r ? c.sy : c.y; const dx = x - u.x, dy = y - u.y; u.kier = (W.dom ? dx : dx - dy) < 0 ? -1 : 1; u.tyl = (W.dom ? dy : dx + dy) < 0 ? 1 : 0; };
  const pusto = (u, x, y) => { const d = Math.hypot(x - u.x, y - u.y), n = Math.ceil(d / .35); for (let i = 1; i <= n; i++) { const a = u.x + (x - u.x) * i / n, b = u.y + (y - u.y) * i / n; if (siat[kl(Math.min(PX - 1, Math.max(0, a | 0)), Math.min(PY - 1, Math.max(0, b | 0)))]) return false; } return true; };
  function rozsun(a, dt) { // zolnierze nie stoja jeden w drugim
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const u = a[i], q = a[j]; if (!u.j.lot !== !q.j.lot) continue; const gr = (u.j.gr || .33) + (q.j.gr || .33); let dx = q.x - u.x, dy = q.y - u.y; const d = Math.hypot(dx, dy); if (d >= gr) continue; if (d < .01) { dx = u.jx - q.jx + .01; dy = u.jy - q.jy; } const m = Math.min(1, dt * 5) * (gr - d) * .5 / (Math.hypot(dx, dy) || 1);
      for (const [w, z] of [[u, -m], [q, m]]) { const x = Math.max(.3, Math.min(PX - .3, w.x + dx * z)), y = Math.max(.3, Math.min(PY - .3, w.y + dy * z)); if (w.j.lot || w.j.skok || !siat[kl(x | 0, y | 0)]) { w.x = x; w.y = y; } } } }
  function krokiem(u, c, v, duch) {
    if (c.r) { if (!u.pr || u.pr.c !== c || u.pr.t < w.t) { const m = .12, x = Math.max(c.x - m, Math.min(c.x + c.rw + m, u.x + u.jx)), y = Math.max(c.y - m, Math.min(c.y + c.rh + m, u.y)); u.pr = { c, x, y, ok: pusto(u, x, y), t: w.t + .25 + los() * .1 }; } if (u.pr.ok) { idz(u, u.pr.x, u.pr.y, v); return null; } } // zejscie po polu odleglosci; zwraca mur, ktory stoi na drodze
    const f = pole(c, duch, u.j.mur > 3 ? 1.5 : 7), x = Math.max(0, Math.min(PX - 1, u.x | 0)), y = Math.max(0, Math.min(PY - 1, u.y | 0)); let n = null, o = f[kl(x, y)];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= PX || b >= PY || (!i && !j)) continue; const q = siat[kl(a, b)]; if (i && j && (siat[kl(a, y)] || siat[kl(x, b)] || q)) continue; const e = f[kl(a, b)] + ((u.id * 7 + a * 3 + b * 5) % 8) * .03; if (e < o) { o = e; n = [a, b, q]; } }
    if (!n) return idz(u, c.sx || c.x, c.sy || c.y, v), null; if (n[2] && n[2].k === 'mur' && !duch) return n[2]; idz(u, n[0] + .5 + u.jx, n[1] + .5 + u.jy, v); return null; }
  const dom = { sx: 0 };
  const CELU = { mur: q => q.k === 'mur', obrona: q => q.B.ob, sklad: q => q.k === 'sklad', zamek: q => q.k === 'zamek' }, zwykly = q => q.k !== 'mur' && q.k !== 'proch';
  const moc = u => (u.bob > w.t ? 1.3 : 1) * (u.kla > w.t ? .75 : 1);
  const pocisk = (t, u, c, o) => w.poc.push({ t, x0: u.x, y0: u.y, z0: .7, x1: c.r ? c.sx : c.x, y1: c.r ? c.sy : c.y, z1: c.r ? .6 : .5, c: 0, d: u.d * moc(u), ...o });
  function ruchJ(u, dt) {
    const j = u.j; if (u.siec > w.t) { u.st = 'stoi'; return; } const sz = (w.t < w.szyb ? 1.7 : 1) * (u.bob > w.t ? 1.25 : 1) * (u.kla > w.t ? .62 : 1), v = j.pr * dt * sz; u.cd -= dt * sz; u.ud -= dt;
    if (j.cel === 'swoi') { const bij = q => q !== u && q.j.cel !== 'swoi', c = (u.k === 'medyk' && naj(w.jed, u, q => bij(q) && q.hp < q.max)) || naj(w.jed, u, bij); u.st = 'idz'; if (!c) { u.st = 'stoi'; return; } if (ood(u, c) > 1.6) { const b = naj(w.bud, c, q => q.k !== 'mur'); (c.j.lot || !b || krokiem(u, b, v)) && idz(u, c.x, c.y, v * .7); } else u.st = 'stoi';
      if (u.k === 'dobosz') { let ile = 0; for (const q of w.jed) if (q !== u && ood(u, q) < j.zas) { q.bob = w.t + .4; ile++; } if (ile && u.cd <= 0) { u.cd = .5; u.ud = .25; w.zd.push({ t: 'beben', x: u.x, y: u.y, r: j.zas }); } return; }
      if (u.cd <= 0) { let ile = 0; for (const q of zyje(w.jed)) if (q !== u && q.hp < q.max && ood(u, q) < j.zas) { q.hp = Math.min(q.max, q.hp + u.d); ile++; w.zd.push({ t: 'leczy', x: q.x, y: q.y }); } if (ile) { u.cd = j.co; u.ud = .35; } } return; }
    let c = null; if ((!j.cel || j.cel === 'sklad') && !j.lot && !j.min) { c = naj(w.wr, u); if (c && ood(u, c) > Math.max(2.4, Math.min(4, j.zas))) c = null; }
    if (!c) { if (!u.c || u.c.hp <= 0) u.c = (CELU[j.cel] && naj(w.bud, u, CELU[j.cel])) || (j.min && naj(w.bud, u, q => zwykly(q) && ood(u, q) >= j.min)) || naj(w.bud, u, zwykly) || naj(w.bud, u, q => q.k !== 'mur'); c = u.c; }
    if (!c) { u.st = 'stoi'; return; }
    if (ood(u, c) > j.zas) { u.st = 'idz'; if (j.lot || j.skok || !c.r) { idz(u, c.r ? c.sx : c.x, c.r ? c.sy : c.y, v); return; } const m = krokiem(u, c, v); if (!m) return; if (ood(u, m) > j.zas) return idz(u, m.sx, m.sy, v); c = m; }
    u.st = 'bije'; patrz(u, c); if (u.cd > 0) return; u.cd = j.co; u.ud = .3; const d = ood(u, c);
    if (u.k === 'bombiarz') { u.hp = 0; w.padli.bombiarz = (w.padli.bombiarz || 0) + 1; buch(c.sx || c.x, c.sy || c.y, 1.5, u.d * moc(u), 1, 0, 9); return; }
    if (j.lot) { w.poc.push({ t: 'bomba', x0: u.x, y0: u.y, z0: j.lot, x1: u.x, y1: u.y, z1: 0, c: 0, cz: .35, d: u.d * moc(u), obsz: j.obsz, swoj: 1 }); return; }
    if (u.k === 'strzelec') return pocisk('kulka', u, c, { cz: .18, na: c });
    if (u.k === 'harpunnik') { const dx = (c.sx || c.x) - u.x, dy = (c.sy || c.y) - u.y, l = Math.hypot(dx, dy) || 1; return pocisk('harpun', u, c, { cz: .1 + d * .04, na: c, dalej: [dx / l, dy / l] }); }
    if (u.k === 'rakiety') { const x = c.sx || c.x, y = c.sy || c.y; for (let i = 0; i < 6; i++) { const a = los() * 6.3, r = Math.sqrt(los()) * 1.7; pocisk('rakieta', u, c, { z0: 1, x1: x + cos(a) * r, y1: y + sin(a) * r, z1: 0, cz: .7 + i * .13, obsz: j.obsz, swoj: 1 }); } return; }
    if (j.poc) return pocisk(j.poc, u, c, { z0: u.k === 'zolw' ? 1.1 : .6, cz: .15 + d * .05, obsz: j.obsz, swoj: 1, mn: j.mur });
    if (u.k === 'malpa' && (c.k === 'sklad' || c.k === 'zamek')) { w.kradz = Math.min(W.lup.g * .35, w.kradz + 1.6); w.zd.push({ t: 'moneta', x: u.x, y: u.y }); }
    if (j.trzyma && c.r) { c.cd = Math.max(c.cd, j.trzyma); c.trz = w.t + j.trzyma; }
    c.r ? rana(c, u.d * moc(u) * (c.k === 'mur' ? j.mur || 1 : 1)) : ranaU(c, u.d * moc(u)); w.zd.push({ t: 'cios', x: c.r ? (u.x + c.sx) / 2 : c.x, y: c.r ? (u.y + c.sy) / 2 : c.y }); }
  function ruchW(u, dt) { u.cd -= dt; u.ud -= dt; const c = naj(w.jed, u, q => !q.j.lot || u.k === 'zbir'); if (!c || ood(u, c) > (w.alarm ? 30 : 9)) { u.st = 'stoi'; return; } if (ood(u, c) > u.j.zas) { u.st = 'idz'; idz(u, c.x, c.y, u.j.pr * dt); return; } u.st = 'bije'; patrz(u, c); if (u.cd > 0) return; u.cd = u.j.co; u.ud = .3; u.k === 'zbir' ? w.poc.push({ t: 'kulka', x0: u.x, y0: u.y, z0: .7, x1: c.x, y1: c.y, z1: .5 + (c.j.lot || 0), c: 0, cz: .18, d: u.d, na: c }) : (ranaU(c, u.d), w.zd.push({ t: 'cios', x: c.x, y: c.y })); }
  const strazn = (b, k) => { const j = WROG[k]; w.wr.push({ id: nid++, k, x: b.sx + los() * .6 - .3, y: b.y + b.rh + .3, hp: j.hp * mn, max: j.hp * mn, d: j.d * mn, j, cd: .5, jx: 0, jy: 0, rw: 0, st: 'idz', kier: 1, tyl: 0, ud: 0, our: 0, dom: b }); }, ktoS = () => W.dom ? (los() < .6 ? 'zbir' : 'pancerny') : W.lv > 2.6 && los() < .3 ? 'pancerny' : W.lv > 1.9 && los() < .45 ? 'zbir' : 'kosciej';
  function ruchB(b, dt) { const B = b.B, o = { x: b.sx, y: b.sy }; b.cd -= dt; if (b.cd > 0) return;
    if (b.k === 'dzwon') { b.cd = .2; if (w.alarm || !naj(w.jed, o, q => ood(o, q) < B.zas)) return; w.alarm = w.t + .01; w.zd.push({ t: 'dzwon', x: b.sx, y: b.sy }); const n = w.bud.filter(q => q.hp > 0 && q.k === 'straz'); for (const q of n.length ? n : [b]) for (let i = 0; i < 2; i++) strazn(q, ktoS()); return; }
    if (b.k === 'totem') { b.cd = .25; let n = 0; for (const u of w.jed) if (ood(o, u) < B.zas) { u.kla = w.t + .4; n++; } b.dziala = n > 0; return; }
    if (b.k === 'straz') { if (zyje(w.wr).filter(q => q.dom === b).length >= 3 || !naj(w.jed, b, q => ood(o, q) < 11)) { b.cd = 1; return; } b.cd = Math.max(4.5, 8 - W.lv * .6); strazn(b, ktoS()); return; }
    if (b.k === 'zamek' && !w.herszt && naj(w.jed, o, q => ood(o, q) < 5.5)) { w.herszt = 1; strazn(b, 'herszt'); w.zd.push({ t: 'herszt', x: b.sx, y: b.sy }); }
    const ok = q => (B.niebo || !q.j.lot) && ood(o, q) <= B.zas && ood(o, q) >= (B.min || 0); let c = naj(w.jed, o, ok); if (c && b.k === 'balista') c = w.jed.filter(q => q.hp > 0 && ok(q)).sort((a, q) => q.hp - a.hp)[0]; if (!c) { b.cd = .15; return; } b.cd = B.co; b.strz = w.t; const zW = { wieza: 2.3, zamek: 2.6, balista: 1, mozdz: 1 }[b.k] || .6, p = { x0: b.sx, y0: b.sy, z0: zW, x1: c.x, y1: c.y, z1: .5 + (c.j.lot || 0), c: 0, d: b.d };
    if (b.k === 'mozdz') w.poc.push({ ...p, t: 'granat', z1: 0, cz: 1.15, obsz: B.obsz }); else if (b.k === 'miotacz') w.poc.push({ ...p, t: 'plomien', z0: .9, z1: .3, cz: .28, obsz: B.obsz }); else w.poc.push({ ...p, t: b.k === 'balista' ? 'harpun' : b.k === 'armata' ? 'kula' : 'kulka', cz: .12 + ood(o, c) * .035, na: c }); if (b.k !== 'miotacz') { b.str = w.t; b.kx = c.r ? c.sx : c.x; b.ky = c.r ? c.sy : c.y; w.zd.push({ t: 'strzal', x: b.sx, y: b.sy, z: zW, k: b.k }); } }
  function pulapki() { for (const p of w.pul) if (!p.ok && w.jed.some(u => !u.j.lot && Math.hypot(u.x - p.x, u.y - p.y) < .8)) { p.ok = 1; w.zd.push({ t: 'pulapka', k: p.k, x: p.x, y: p.y }); if (p.k === 'mina') buch(p.x, p.y, 1.6, 75 * (p.mn || mn), 0, 1); else for (const u of w.jed) if (!u.j.lot && Math.hypot(u.x - p.x, u.y - p.y) < 1.9) u.siec = w.t + 3.5; } }
  w.krok = dt => { if (w.koniec) return; if (!w.start) return; w.t += dt;
    for (const b of w.bud) if (b.hp > 0 && (b.B.ob || b.k === 'dzwon')) ruchB(b, dt); pulapki(); for (const u of w.jed) if (u.hp > 0) ruchJ(u, dt); for (const u of w.wr) if (u.hp > 0) ruchW(u, dt);
    for (const p of w.poc) { p.c += dt; if (p.c < p.cz) { if (p.na && p.na.hp > 0 && !p.na.r) { p.x1 = p.na.x; p.y1 = p.na.y; } continue; } p.ok = 1; if (p.t === 'plomien') { for (const u of w.jed) if (!u.j.lot && Math.hypot(u.x - p.x1, u.y - p.y1) < p.obsz) ranaU(u, p.d); } else if (p.obsz) buch(p.x1, p.y1, p.obsz, p.d, p.swoj, !p.swoj, p.mn || (p.t === 'salwa' ? 2 : 1)); else if (p.na) { p.na.r ? rana(p.na, p.d) : ranaU(p.na, p.d, 1);
      if (p.dalej) { const q = { x: p.x1 + p.dalej[0] * 1.8, y: p.y1 + p.dalej[1] * 1.8 }, e = naj(w.wr, q), g = naj(w.bud, q, b => b !== p.na); if (e && e !== p.na && ood(q, e) < 1) ranaU(e, p.d * .6, 1); else if (g && ood(q, g) < .8) rana(g, p.d * .6); } } } w.poc = w.poc.filter(p => !p.ok);
    for (const k of w.krag) { if (k.t === 'rum') { for (const u of zyje(w.jed)) if (ood(k, u) < k.r) u.hp = Math.min(u.max, u.hp + k.h * dt); } else { for (const b of zyje(w.bud)) if (ood(k, b) < k.r) rana(b, k.h * dt); for (const u of zyje(w.wr)) if (ood(k, u) < k.r) ranaU(u, k.h * .5 * dt); } } w.krag = w.krag.filter(k => k.do > w.t); w.jed = zyje(w.jed); w.wr = zyje(w.wr); rozsun(w.jed, dt); rozsun(w.wr, dt);
    if (cele.every(b => b.hp <= 0) || w.t >= w.LIM || (!w.jed.length && !Object.values(w.armia).some(n => n > 0) && !w.poc.length && !w.krag.some(k => k.t === 'ogien') && !w.roz.salwa && !(w.roz.um && (w.kl === 'her' || w.kl === 'ogn')))) w.stop(); };
  w.procent = () => Math.floor(100 * cele.filter(b => b.hp <= 0).length / cele.length); w.gw = () => zamek.hp > 0 ? 0 : w.procent() >= 100 ? 3 : w.procent() >= 70 ? 2 : 1; w.stop = () => { if (!w.koniec) w.koniec = w.gw() ? 'wygrana' : 'odwrot'; };
  return w; }
const { cos, sin } = Math;
const SZANSA_K = .3;
function poBitwie(s, w, t = Date.now()) { // zolnierze, lup, gwiazdki
  const W = w.W, g = w.gw(), pr = w.procent(), o = { g: 0, d: 0, p: 0, xp: 0, gw: g, pr, win: g > 0, padli: w.padli };
  const ku = w.bud.find(q => q.k === 'kuznia'), juz = W.i >= 0 && s.arch[W.i] && s.arch[W.i].kz; if (ku && ku.hp <= 0 && !juz && Math.random() < SZANSA_K) { const k = S.oferta(s)[0]; if (k) { S.dodajKarte(s, k); o.kradK = k; if (W.i >= 0) s.arch[W.i] = { ...(s.arch[W.i] || { g: 0, t }), kz: 1 }; } } for (const k in w.padli) s.woj[k] = Math.max(0, (s.woj[k] || 0) - w.padli[k]);
  const st = W.i >= 0 ? s.arch[W.i] : null, pierw = g > 0 && !(st && st.g > 0), m = pierw ? 1 : st && st.g ? .4 : .3; o.pierw = pierw; o.g = Math.round(W.lup.g * m * pr / 100 * (g ? 1 : .8)); o.d = Math.round(W.lup.d * m * pr / 100 * (g ? 1 : .8)); o.kr = Math.round(w.kradz); o.g += o.kr;
  if (W.i >= 0) { const bylo = st ? st.g : 0; if (pierw) o.p += W.lup.p; o.p += Math.max(0, g - Math.max(1, bylo)) * 2; if (g) { if (!S.podbite(s)) s.zb.danina = t; s.arch[W.i] = { g: Math.max(g, bylo), t }; } } else if (g) { o.p += W.lup.p + g - 1; s.dzika++; }
  o.xp = Math.round((g ? 40 + 22 * Math.max(0, W.i >= 0 ? W.i : W.nr * .5) : 12) * (pierw || W.i < 0 ? 1 : .5)); s.g += o.g; s.d += o.d; s.p += o.p; o.lvl = S.dodajXp(s, o.xp); if (pierw) { s.kart = S.oferta(s); o.karta = 1; } if (g) { S.dzien(s, 'podboj', 1, t); o.zn = znalezisko(s, g, t); } return o; }
const ZNAL = [ // co lezy w ruinach po bitwie: nic wielkiego, ale za kazdym razem moze byc cos innego
  { k: 'skrz', w: 12, n: 'Zakopana skrzynka', o: 'Zwykła skrzynka trafia do Skrzyń.', f: (s, t) => S.dajS(s, 0, t) },
  { k: 'mapa', w: 18, n: 'Mapa skarbu', o: 'W następnym rejsie dostaniesz na start dodatkową kartę (tylko na ten rejs).', f: s => { s.bonR = Math.min(2, (s.bonR || 0) + 1); } },
  { k: 'perly', w: 14, n: 'Sakiewka pereł', o: '+3 perły.', f: s => { s.p += 3; } },
  { k: 'rum', w: 16, n: 'Beczka starego rumu', o: 'Żołnierze wrócili w dobrym humorze: +60 złota.', f: s => { s.g += 60; } },
  { k: 'nic', w: 40 } ];
function znalezisko(s, g, t) { let r = Math.random() * ZNAL.reduce((a, z) => a + z.w, 0) * (g === 3 ? .8 : 1); for (const z of ZNAL) { r -= z.w; if (r < 0) { if (!z.f) return null; z.f(s, t); return { k: z.k, n: z.n, o: z.o }; } } return null; }
/* ---------- najazd na wyspe gracza: baza broni sie sama ---------- */
const NA_DOM = { twierdza: 'zamek', skarbiec: 'sklad', magazyn: 'sklad', straznica: 'straz' };
function uklad(s) { // migawka wyspy: wystarczy do powtorki, nawet gdy gracz potem cos przestawi
  const u = [], TH = s.b.twierdza;
  for (const b in s.poz) { const [w, h] = S.rozm(b), l = b === 'ciesle' ? 1 : Math.max(1, s.b[b]); if (!s.b[b] && b !== 'ciesle') continue; const k = NA_DOM[b] || 'chata', hp = k === 'zamek' ? 2000 : k === 'sklad' ? 175 * w * h : 140 * w * h;
    u.push({ k, x: s.poz[b][0], y: s.poz[b][1], w, h, hp, mn: k === 'zamek' ? 1 + .22 * (TH - 1) : 1 + .2 * (l - 1), b, l, bije: k === 'zamek' && TH >= 2 }); }
  for (const o of s.ob) if (o.l > 0) { const O = S.OBRONY[o.k], [w, h] = O.r; u.push({ k: O.b, x: o.x, y: o.y, w, h, mn: 1 + (o.k === 'mur' ? .5 : .3) * (o.l - 1), o: o.k, l: o.l }); }
  return u; }
let WODA = null;
const wodaM = () => WODA || (WODA = Uint8Array.from({ length: S.GX * S.GY }, (_, c) => S.ladT(c % S.GX, c / S.GX | 0) ? 0 : 1));
const PLEMIE = [[], ['majtek', 'strzelec'], ['osilek', 'bombiarz'], ['krab', 'malpa'], ['medyk', 'papuga', 'taran'], ['harpunnik', 'zolw', 'dzialo'], ['balon', 'dobosz'], ['osmiornica', 'rakiety']];
function armiaN(TH, n, los) { // wojsko napastnikow rosnie z Twierdza i z liczba odpartych napadow
  const typy = [].concat(...PLEMIE.slice(1, Math.min(7, TH) + 1)), a = {}; let m = (TH < 2 ? 2 : 12) + 6 * Math.min(TH, 6) + 2 * Math.max(0, TH - 6) + Math.min(16, 1.5 * n);
  for (let p = 0; m > 0 && p < 200; p++) { const k = typy[los() * typy.length | 0], c = JEDN[k].m; if (c > m) continue; a[k] = (a[k] || 0) + 1; m -= c; } return a; }
function najazdW(s, nap, los) { const TH = s.b.twierdza; return { n: 'Twoja wyspa', o: '', dom: 1, lv: 1 + .25 * (TH - 1), PX: S.GX, PY: S.GY, LIM: 150, u: nap.uk || uklad(s), woda: wodaM(), tlo: 1, lup: { g: 0, d: 0, p: 0 } }; }
const LOS = z => () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function Najazd(s, nap) { // ta sama migawka i ziarno daja zawsze te sama bitwe
  const los = LOS(nap.ziarno), TH = nap.th || s.b.twierdza, ar = nap.ar, lv = Math.max(1, Math.min(7, TH - 1)), w = Bitwa({ woj: { ...ar }, wul: Object.fromEntries(Object.keys(JEDN).map(k => [k, lv])), b: {}, kl: 'ogn', max: 1 }, najazdW(s, nap, los), los);
  const pola = []; for (let c = 0; c < S.GX * S.GY; c++) if (w.wolne[c]) pola.push([c % S.GX + .5, (c / S.GX | 0) + .5]);
  const a = los() * 6.283, cx = 14 + Math.cos(a) * 20, cy = 12 + Math.sin(a) * 20, blisko = pola.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy)).slice(0, 9);
  const tank = ['osilek', 'krab', 'zolw', 'taran', 'osmiornica'], kol = []; for (const k in ar) for (let i = 0; i < ar[k]; i++) kol.push([tank.includes(k) ? 0 : JEDN[k].zas > 3 ? 2 : 1, k]); kol.sort((p, q) => p[0] - q[0]);
  let i = 0; w.ai = () => { const fala = w.t < .01 ? 0 : w.t < 2.5 ? 1 : 2; while (i < kol.length && kol[i][0] <= fala) { const p = blisko[i % blisko.length]; w.postaw(kol[i][1], p[0] + (los() - .5) * .6, p[1] + (los() - .5) * .6); i++; } if (!w.start && kol.length) { w.start = true; } };
  const k0 = w.krok; w.krok = dt => { w.ai(); k0(dt); }; return w; }
/* nagranie najazdu gracza: uklad wyspy, wojsko napastnika, ziarno i jego ruchy. L.n to numer kroku, w ktorym cos sie stalo */
const setne = x => Math.round(x * 100) / 100;
function nagrywaj(s, w, G, ziarno) {
  const L = { v: 1, z: ziarno, uk: G.baza.uk, th: G.baza.th || 1, sty: G.baza.sty || {}, a: { woj: Object.fromEntries(Object.entries(s.woj).filter(([, n]) => n > 0)), wul: { ...s.wul }, kl: s.kl || 'ogn', max: s.max, bat: s.b.bateria || 0, taw: s.b.tawerna || 0 }, roz: { ...w.roz }, ev: [], pad: [], kon: 0 };
  let n = 0; const juz = new Set, krok = w.krok, postaw = w.postaw, rozkaz = w.rozkaz;
  w.postaw = (k, x, y) => { x = setne(x); y = setne(y); if (!postaw(k, x, y)) return false; L.ev.push([n, 0, k, x, y]); return true; };
  w.rozkaz = (r, x, y) => { x = setne(x); y = setne(y); if (!rozkaz(r, x, y)) return false; L.ev.push([n, 1, r, x, y]); return true; };
  w.krok = dt => { if (w.koniec || !w.start) return; krok(dt); n++; for (const b of w.bud) if (b.hp <= 0 && !juz.has(b.id)) { juz.add(b.id); L.pad.push([b.id, n]); } };
  w.nagranie = () => ({ ...L, kon: n, pr: w.procent(), gw: w.gw() }); return w; }
/* odtworzenie: ta sama bitwa z tych samych ruchow; budynki padaja dokladnie wtedy, co u napastnika, nawet gdy inny telefon liczy ulamki odrobine inaczej */
function Odtworz(L) {
  const licz = x => Number.isFinite(+x) ? +x : 0, A = L.a || {}, uk = (L.uk || []).filter(q => q && BAZA[q.k] && (!q.o || S.OBRONY[q.o]) && (!q.b || S.BUDYNKI[q.b] || q.b === 'ciesle')).map(q => ({ ...q, x: licz(q.x), y: licz(q.y) })), th = Math.max(1, Math.min(7, licz(L.th)));
  const s = { woj: {}, wul: {}, b: { twierdza: th, bateria: licz(A.bat), tawerna: licz(A.taw) }, kl: ROZK.um.n[A.kl] ? A.kl : 'ogn', max: licz(A.max) }; for (const k in JEDN) { if ((A.woj || {})[k] > 0) s.woj[k] = licz(A.woj[k]); s.wul[k] = Math.max(1, Math.min(7, licz((A.wul || {})[k]) || 1)); }
  const w = Bitwa(s, { ...najazdW(s, { uk }), LIM: 180 }, LOS(licz(L.z))), ev = L.ev || [], pad = new Map(L.pad || []), kon = Math.min(3700, licz(L.kon)), krok = w.krok, stop = w.stop; w.roz = { salwa: licz((L.roz || {}).salwa), rum: licz((L.roz || {}).rum), um: 1 };
  let n = 0, i = 0; w.chron = b => !(pad.get(b.id) <= n + 1); w.stop = () => { if (n >= kon) stop(); };
  w.krok = dt => { if (w.koniec) return; while (i < ev.length && ev[i][0] <= n) { const [, t, k, x, y] = ev[i++]; t ? w.rozkaz(k, x, y) : w.postaw(k, x, y); } w.start = true; krok(dt); n++; for (const [id, q] of pad) if (q <= n) w.ruina(id); if (n >= kon) stop(); };
  return w; }
function nowaMigawka(s, nap) { nap.uk = uklad(s); nap.th = s.b.twierdza; nap.ziarno = 1 + (Math.random() * 1e9 | 0); nap.ar = armiaN(s.b.twierdza, s.stat.ob || 0, LOS(nap.ziarno + 7)); return nap; }
function rozegraj(s, nap) { const w = Najazd(s, nap); for (let n = 0; !w.koniec && n < 4000; n++) w.krok(.05); if (!w.koniec) w.stop(); return { pr: w.procent(), gw: w.gw(), padli: w.padli }; }
const NOWE = { nagrywaj, Odtworz, LOS, SZANSA_K, SZKOLY, uklad, armiaN, najazdW, Najazd, nowaMigawka, rozegraj, PLEMIE, pojA, kolJ, dostJ, JEDN, WROG, BAZA, POJ, WYSPY, ROZK, PX, PY, rozloz, wyspaNr, dzika, poziomJ, staty, zajete: zaj, czasJ, czemuNieJ, szkol, wojsko, zostaloS, szkolPerly, szkolSzybko, cofnijJ, kosztUJ, czemuNieU, ulepszJ, czekaW, dostepna, daninaH, danina, ileR, Bitwa, poBitwie };
for (const k in NOWE) if (k in S) throw Error('zajeta nazwa ' + k); Object.assign(S, NOWE);
if (typeof module !== 'undefined') module.exports = S;
})();

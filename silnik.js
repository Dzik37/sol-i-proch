/* Zasady gry, bez grafiki. Dziala w przegladarce (window.S) i w Node (testy). */
(function (root) {
'use strict';
const KOPIA = o => JSON.parse(JSON.stringify(o));

/* dane: karty.js (karty) i dane.js (rody, slowa kluczowe, talizmany, pamiatki, zlecenia) */
const W_NODE = typeof module !== 'undefined', KARTY = W_NODE ? require('./karty.js') : root.KARTY, DANE = W_NODE ? require('./dane.js') : root.DANE;
const { RUM, RODY, RZAD, CECHY, TALIZMANY, PAMIATKI, KLATWY, SLAWA, slawaDo, ZLECENIA, ZLEC_NAG, SKRZYNIE, PASAT, DUET_ILE, DUETY, KAP_ILE, KAPRODY, ZGRANA, HASLO, opisE, opisM, ile } = DANE;
/* klasy: cecha dziala zawsze, karty dochodza z poziomem kapitana */
const KLASY = {
  ogn: { n: 'Ogniomistrz', i: 'oddech', o: 'Podpala całe załogi i patrzy, jak się kopcą.', c: 'Ogień na wrogach słabnie o 1 na turę, a nie o 2. Płonący wrogowie biją o 15% słabiej', st: ['iskra', 'oddech', 'krzesiwo', 'krzesiwo'] },
  abd: { n: 'Abordażysta', i: 'szable', o: 'Dużo tanich kart i szybkie ciosy.', c: 'Co trzecia karta w turze zadaje celowi dodatkowe 5', st: ['noz', 'szable', 'sztylet', 'sztylet'] },
  pan: { n: 'Pancernik', i: 'kolczatka', o: 'Chowa się za tarczą i bije jej ciężarem.', c: 'Połowa osłony, najwyżej 15, zostaje na następną turę', st: ['kolczatka', 'odwet', 'helm', 'pawez'] },
  her: { n: 'Herszt', i: 'malpka', o: 'Załoga walczy za niego co turę.', c: 'Zaczynasz z małpką, która co turę zadaje 2. Co 8 poziomów kapitana nowa załoga działa o 1 mocniej', st: ['malpka', 'tragarz', 'gwizdek', 'gwizdek'] }
};
/* umiejetnosc: raz na ture za 1 rum; od poziomu UM_POZIOM mocniejsza */
const UM_POZIOM = 4;
const UMIEJ = {
  ogn: { n: 'Podpałka', i: 'iskra', v: [5, 8], e: v => ({ og: v }), o: v => `Nakłada ogień ${v} na wybranego wroga` },
  abd: { n: 'Zza pasa', i: 'noz', v: [2, 3], e: v => ({ dn: v }), o: v => `Dostajesz do ręki ${v} noże. Nóż nic nie kosztuje i zadaje 3` },
  pan: { n: 'Cios tarczą', i: 'odwet', v: [4, 7], e: v => ({ d: v - 1, b: v }), o: v => `Dostajesz ${v} osłony i zadajesz ${v - 1} wybranemu wrogowi` },
  her: { n: 'Rozkaz', i: 'naprzod', v: [0, 4], e: v => ({ ro1: 1, b: v }), o: v => `Najnowszy członek załogi działa od razu${v ? `, a Ty dostajesz ${v} osłony` : ''}` }
};
const umPoz = s => s.lvl >= UM_POZIOM ? 1 : 0;
/* pochodzenie: jeden drobny dodatek wybierany w kreatorze */
const POCH = {
  oficer: { n: 'Oficer marynarki', o: '+1 do osłony', f: { garda: 1 } }, zabijaka: { n: 'Portowy zabijaka', o: '+1 do ciosów', f: { sila: 1 } },
  rybak: { n: 'Dziecko rybaka', o: '+12 życia', f: { serce: 2 } }, kupiec: { n: 'Zbankrutowany kupiec', o: '+120 złota, 3 perły', f: { g: 120, p: 3 } }
};

const BUDYNKI = {
  twierdza: { n: 'Twierdza', o: 'Serce wyspy. Żaden budynek nie może mieć wyższego poziomu niż ona.', sek: 40,
    daje: ['', '+10 życia kapitana', '+20 życia i rejs na Wody Węża', '+30 życia i rejs na Wody Widma', '+40 życia', '+50 życia'], koszt: [null, null, [160, 110, 4], [380, 260, 12], [700, 560, 20], [1400, 1150, 36]], lud: [0, 0, 0, 5, 14, 28] },
  kuznia: { n: 'Kuźnia', o: 'Kuje broń. Pozwala ulepszać karty w talii.', sek: 40,
    daje: ['', 'Ulepszasz karty w talii', 'Ulepszanie kart tańsze o 10 złota', 'Każdy atak zadaje 1 obrażenie więcej', 'Ulepszanie kart tańsze o 20 złota', 'Każdy atak zadaje 2 obrażenia więcej'], koszt: [null, [60, 40, 0], [140, 90, 3], [300, 200, 9], [540, 420, 14], [1000, 820, 24]] },
  tawerna: { n: 'Tawerna', o: 'Tu odpoczywa załoga. Po każdej wygranej leczy kapitana.', sek: 40,
    daje: ['', 'Leczy 3 po walce', 'Leczy 5 po walce', 'Leczy 8 po walce', 'Leczy 10 po walce', 'Leczy 12 po walce'], koszt: [null, [50, 50, 0], [130, 100, 3], [290, 210, 9], [520, 430, 14], [960, 840, 24]] },
  bateria: { n: 'Bateria dział', o: 'Ostrzeliwuje wroga na początku każdej walki.', sek: 50,
    daje: ['', 'Ostrzał za 4', 'Ostrzał za 7', 'Ostrzał za 12', 'Ostrzał za 15', 'Ostrzał za 18'], koszt: [null, [90, 70, 1], [180, 130, 4], [340, 240, 10], [600, 460, 15], [1100, 900, 26]] },
  skarbiec: { n: 'Skarbiec', o: 'Zarabia złoto, także gdy nie grasz, i powiększa łupy.', sek: 40, rece: 1,
    daje: ['', '5 złota na minutę', '10 złota na minutę', '15 złota na minutę i 30% więcej złota z rejsów', '20 złota na minutę', '25 złota na minutę'], koszt: [null, [40, 60, 0], [110, 120, 3], [240, 240, 8], [420, 460, 13], [800, 900, 22]] },
  tartak: { n: 'Tartak', o: 'Dostarcza drewno, także gdy nie grasz.', sek: 12, rece: 1,
    daje: ['', '6 drewna na minutę', '12 drewna na minutę', '18 drewna na minutę', '24 drewna na minutę', '30 drewna na minutę'], koszt: [null, [40, 0, 0], [110, 50, 2], [240, 120, 6], [460, 240, 12], [900, 480, 20]] },
  farma: { n: 'Farma', o: 'Karmi mieszkańców. Nadwyżka trafia do spiżarni i na wyprawy.', sek: 25, rece: 1, daje: ['', ...[30, 60, 100, 150, 220].map(v => `${v} jedzenia na godzinę`)], koszt: [null, [40, 45, 0], [110, 100, 1], [220, 190, 5], [420, 400, 10], [800, 780, 18]] },
  studnia: { n: 'Studnia', o: 'Daje wodę do picia. Bez niej nikt tu długo nie wytrzyma.', sek: 25, daje: ['', ...[36, 80, 140, 220, 330].map(v => `${v} wody na godzinę`)], koszt: [null, [35, 35, 0], [100, 80, 1], [200, 170, 4], [400, 360, 9], [760, 700, 16]] },
  magazyn: { n: 'Magazyn', o: 'Mieści więcej jedzenia i wody. Tartak i Skarbiec dłużej pracują bez odbierania.', sek: 45, od: 2, daje: ['', ...[200, 340, 560, 880, 1400].map((v, i) => `Miejsce na ${v} jedzenia i wody, zbiory większe o ${50 * (i + 1)}%`)], koszt: [null, [80, 110, 0], [150, 180, 2], [260, 300, 6], [480, 560, 11], [900, 1050, 20]] },
  rybacy: { n: 'Chata rybaka', o: 'Ryby na obiad, a w sieci czasem trafi się perła.', sek: 45, od: 2, rece: 1, daje: ['', ...[18, 36, 60, 90, 130].map((v, i) => `${v} jedzenia na godzinę i perła co ${['6 godzin', '3 godziny', '2 godziny', '1,5 godziny', '1,2 godziny'][i]}`)], koszt: [null, [80, 90, 1], [150, 150, 3], [270, 260, 7], [500, 480, 12], [920, 900, 20]] },
  stocznia: { n: 'Stocznia', o: 'Buduje statek załogi. Wysyłasz go na wyprawy, a łupy płyną same, także w nocy.', sek: 60, od: 2, daje: ['', ...[3, 4, 5, 6, 7].map((v, i) => `Załoga do ${v} osób, ładownia ${210 + 60 * i}, ulepszenia statku do ${i + 1}`)], koszt: [null, [120, 140, 2], [210, 230, 5], [380, 400, 10], [680, 720, 16], [1250, 1300, 28]] },
  plac: { n: 'Plac ćwiczeń', o: 'Kapitan trenuje tu na kukłach i szybciej zdobywa poziomy.', sek: 45, od: 2, daje: ['', '10% więcej doświadczenia', '20% więcej doświadczenia', '30% więcej doświadczenia', '40% więcej i 1 karta więcej na start walki', '50% więcej i 1 karta więcej na start walki'], koszt: [null, [100, 80, 1], [180, 140, 4], [320, 260, 9], [580, 480, 15], [1050, 900, 25]] },
  wrozka: { n: 'Namiot wróżki', o: 'Wróżka zagląda w karty. W rejsie wymieniasz karty, które dostajesz do wyboru.', sek: 50, od: 3, daje: ['', '1 wymiana na rejs', '2 wymiany na rejs', '3 wymiany na rejs', '4 wymiany na rejs', '5 wymian na rejs'], koszt: [null, [160, 120, 5], [240, 190, 7], [380, 320, 11], [640, 540, 17], [1150, 980, 28]] },
  latarnia: { n: 'Latarnia', o: 'Prowadzi statek załogi bezpieczną drogą.', sek: 50, od: 3, daje: ['', ...[10, 20, 30, 40, 50].map(v => `Statek załogi traci na wyprawie o ${v}% mniej życia`)], koszt: [null, [150, 160, 4], [230, 240, 6], [370, 380, 10], [640, 660, 16], [1150, 1180, 26]] }
};
Object.assign(BUDYNKI, {
  koszary: { n: 'Koszary', o: 'Szkolą ludzi do armii. Z armią podbijasz wrogie wyspy, a w domu pomaga Ci bronić się przed piratami.', sek: 45, od: 1, daje: ['', ...[12, 18, 26, 34, 44].map((v, i) => `Armia na ${v} miejsc${['. Majtek i Strzelec', '. Nowi: Osiłek i Bombiarz', '. Nowa: Medyczka', '. Nowy: Harpunnik', '. Nowy: Dobosz'][i]}`)], koszt: [null, [70, 60, 0], [220, 210, 5], [400, 380, 10], [720, 680, 16], [1300, 1200, 28]] },
  straznica: { n: 'Strażnica', o: 'Wypatruje piratów. Pomaga w obronie i chroni skarbiec, a ogniskiem na szczycie zwabisz piratów, kiedy chcesz.', sek: 45, od: 2, daje: ['', ...[4, 8, 12, 16, 20].map((v, i) => `W obronie zaczynasz z ${v} osłony, a piraci kradną o ${12 * (i + 1)}% mniej`)], koszt: [null, [90, 100, 1], [170, 180, 4], [320, 330, 8], [600, 600, 14], [1100, 1100, 24]] },
  zwierzyniec: { n: 'Zwierzyniec', o: 'Oswaja morskie stwory. Szkoli je osobno, więc Koszary mogą w tym czasie pracować.', sek: 48, od: 2, daje: ['', ...[4, 7, 10, 14, 18].map((v, i) => `Armia większa o ${v} miejsc. ${['Nowy: Krab pancerny', 'Nowa: Małpa', 'Nowa: Papuga', 'Nowy: Żółw z armatą', 'Nowa: Ośmiornica'][i]}`)], koszt: [null, [150, 140, 2], [250, 230, 5], [440, 410, 11], [780, 730, 18], [1400, 1300, 30]] },
  warsztat: { n: 'Warsztat', o: 'Buduje machiny oblężnicze. Wolne i drogie, ale mury ich nie zatrzymają.', sek: 52, od: 3, daje: ['', ...[4, 7, 10, 14, 18].map((v, i) => `Armia większa o ${v} miejsc${['. Nowy: Taran', '. Nowe: Działo polowe', '. Nowy: Balon', '. Nowa: Wyrzutnia rakiet', ''][i]}`)], koszt: [null, [220, 240, 4], [330, 350, 8], [520, 540, 13], [860, 880, 20], [1500, 1500, 32]] },
  krawiec: { n: 'Krawiec', o: 'Szyje płaszcze i kapelusze. Tu zmienisz wygląd kapitana.', sek: 40, daje: ['', 'Zmieniasz strój, kapelusz, fryzurę i imię, kiedy chcesz'], koszt: [null, [70, 60, 0]] },
  akademia: { n: 'Akademia', o: 'Szkoła kapitanów. Tu zmienisz klasę postaci, a z nią moc i karty klasowe.', sek: 60, od: 2, daje: ['', 'Zmieniasz klasę kapitana, kiedy chcesz'], koszt: [null, [150, 140, 3]] },
  chata2: { n: 'Chata cieśli', ci: 1, o: 'Zamieszka tu drugi budowniczy i poprowadzisz dwie budowy naraz.', sek: 1800, od: 2, daje: ['', 'Drugi budowniczy na stałe'], koszt: [null, [600, 500, 15]] },
  chata3: { n: 'Chata mistrza', ci: 1, o: 'Zamieszka tu trzeci i ostatni budowniczy. Najdroższy dom na wyspie.', sek: 10800, od: 3, daje: ['', 'Trzeci budowniczy na stałe'], koszt: [null, [2000, 1700, 50]] }
});
[['dom1', 'Domek', 1, 1], ['dom2', 'Drugi domek', 2, 1.25], ['dom3', 'Trzeci domek', 3, 1.6], ['dom4', 'Czwarty domek', 4, 2]].forEach(([k, n, od, m]) => { BUDYNKI[k] = { n, dom: 1, od, sek: 20, o: 'Tu mieszkają wyspiarze. Przypływają sami, gdy jest wolne miejsce, jedzenie i woda.', daje: ['', 'Miejsce dla 2 osób', 'Miejsce dla 4 osób', 'Miejsce dla 6 osób', 'Miejsce dla 9 osób', 'Miejsce dla 12 osób'], koszt: [null, ...[[30, 40, 0], [90, 90, 1], [190, 170, 4], [380, 340, 8], [720, 660, 15]].map(q => [Math.round(q[0] * m / 5) * 5, Math.round(q[1] * m / 5) * 5, Math.round(q[2] * m)])] }; });
const DOMY = ['dom1', 'dom2', 'dom3', 'dom4'], PRACA = ['tartak', 'skarbiec', 'farma', 'rybacy'], MAXB = 7;
/* poziomy 6 i 7: koszt rosnie dalej, opis dopisany recznie */
const DAJE67 = {
  twierdza: ['+60 życia', '+70 życia'], kuznia: ['Ulepszanie kart tańsze o 30 złota', 'Każdy atak zadaje 3 obrażenia więcej'], tawerna: ['Leczy 14 po walce', 'Leczy 16 po walce'], bateria: ['Ostrzał za 21', 'Ostrzał za 25'],
  skarbiec: ['30 złota na minutę', '35 złota na minutę'], tartak: ['36 drewna na minutę', '42 drewna na minutę'], farma: ['300 jedzenia na godzinę', '400 jedzenia na godzinę'], studnia: ['450 wody na godzinę', '600 wody na godzinę'],
  magazyn: ['Miejsce na 2000 jedzenia i wody, zbiory większe o 300%', 'Miejsce na 2800 jedzenia i wody, zbiory większe o 350%'], rybacy: ['175 jedzenia na godzinę i perła co godzinę', '230 jedzenia na godzinę i perła co 50 minut'],
  stocznia: ['Załoga do 8 osób, ładownia 510, ulepszenia statku do 6', 'Załoga do 9 osób, ładownia 570, ulepszenia statku do 7'], plac: ['60% więcej doświadczenia', '70% więcej i 2 karty więcej na start walki'],
  wrozka: ['6 wymian na rejs', '7 wymian na rejs'], latarnia: ['Statek załogi traci na wyprawie o 60% mniej życia', 'Statek załogi traci na wyprawie o 70% mniej życia'],
  koszary: ['Armia na 54 miejsca', 'Armia na 66 miejsc'], straznica: ['W obronie zaczynasz z 24 osłony, a piraci kradną o 72% mniej', 'W obronie zaczynasz z 28 osłony, a piraci kradną o 84% mniej'],
  zwierzyniec: ['Armia większa o 22 miejsca', 'Armia większa o 26 miejsc'], warsztat: ['Armia większa o 22 miejsca', 'Armia większa o 26 miejsc']
};
for (const b in BUDYNKI) { const B = BUDYNKI[b]; if (B.koszt.length !== 6) continue; const k = B.koszt[5]; B.koszt.push(k.map(v => Math.round(v * 1.8 / 10) * 10), k.map(v => Math.round(v * 3.1 / 10) * 10)); B.daje.push(...(DAJE67[b] || ['Miejsce dla 15 osób', 'Miejsce dla 18 osób'])); if (B.lud) B.lud.push(45, 65); }
/* placenie: zloto i drewno za budowy, zloto i bursztyn za karty, zloto za wojsko. Perly tylko na skroty (przyspieszanie), kufer admirala i chaty budowniczych.
 DROZ: wyzsze poziomy kosztuja wiecej, bo dochod wyspy rosnie szybciej niz dawne ceny i zloto lezalo bez uzytku */
const DROZ = [0, 1, 1.2, 1.8, 3, 4.5, 5.5, 6.5], okr = v => v < 1000 ? Math.round(v / 5) * 5 : v < 10000 ? Math.round(v / 50) * 50 : Math.round(v / 500) * 500;
for (const b in BUDYNKI) if (!BUDYNKI[b].ci) BUDYNKI[b].koszt = BUDYNKI[b].koszt.map((k, l) => k && [okr(k[0] * DROZ[l]), okr(k[1] * DROZ[l]), 0]);
BUDYNKI.twierdza.lud = [0, 0, 0, 4, 12, 24, 38, 55];

const noweKarty = (b, l) => Object.values(KARTY).filter(k => k.z && k.z[0] === b && k.z[1] === l).map(k => k.n);
function opisBud(b, l) { const n = noweKarty(b, l), d = BUDYNKI[b].daje[l]; return [n.length ? `${n.length > 1 ? 'Nowe karty' : 'Nowa karta'}: ${n.join(', ')}` : '', d].filter(Boolean).join('. '); }
const WODY = ['', 'Wody Kraba', 'Wody Węża', 'Wody Widma'];
/* kazde wody to rejs bez konca: po wladcy plyniesz dalej na nowa mape. Poziom wod = ilu wladcow juz tam padlo, kazdy podnosi trudnosc */
const WODY_E = { 1: { n: 'Ciepłe płycizny', o: 'Po każdej wygranej walce odzyskujesz 4 życia. Częściej trafiają się karty morza i załogi.', rody: ['morze', 'zaloga'] },
  2: { n: 'Jad węża', o: 'Wrogowie mają kolce 1, ale złota jest o 25% więcej. Częściej trafiają się karty ostrzy, prochu i żelaza.', rody: ['ostrze', 'proch', 'zelazo'] },
  3: { n: 'Wieczna mgła', o: 'Połowa walk toczy się nocą, za to każda wygrana daje perłę. Częściej trafiają się karty klątw, rumu i skarbów.', rody: ['klatwa', 'rum', 'skarb'] } }, LV_K = .12;
const wodyR = s => s.rejs && !s.rejs.bez ? s.rejs.wody : 0, lvW = (s, n) => (s.lvW || {})[n] || 0;
/* kazde wody maja trzech wladcow (losowo) i ich straz, ktora walczy pierwsza */
const BOSSY = [[], ['krabmiral', 'krolowa', 'ropuch'], ['waz', 'zelazny', 'hydra'], ['widmo', 'statekw', 'smok']];
const STRAZ = { krabmiral: ['krabik', 'krabik'], krolowa: ['duszek', 'krabik'], waz: ['piranka', 'piranka'], zelazny: ['szczur', 'szczur'], widmo: ['duszek', 'duszek', 'szczur'], statekw: ['papugon', 'bombik'], ropuch: ['gwiazda', 'krabik'], hydra: ['piranka', 'gwiazda'], smok: ['czacha', 'czacha', 'duszek'] };
const GRUPY = [['krabik', 'krabik'], ['szczur', 'papugon'], ['duszek', 'duszek'], ['krabik', 'bombik'], ['szczur', 'krabik'], ['krabik', 'krabik', 'krabik'], ['szczur', 'bombik', 'papugon'], ['duszek', 'duszek', 'bombik'], ['papugon', 'papugon', 'szczur'], ['piranka', 'piranka'], ['piranka', 'krabik'], ['piranka', 'piranka', 'piranka'],
  ['gwiazda', 'gwiazda'], ['mewa', 'mewa'], ['czacha', 'duszek'], ['gwiazda', 'krabik'], ['mewa', 'szczur'], ['czacha', 'czacha'], ['gwiazda', 'piranka'], ['mewa', 'papugon', 'mewa'], ['gwiazda', 'gwiazda', 'gwiazda'], ['czacha', 'bombik', 'czacha']];

/* zamiary: a atak (v obrazenia, n ciosy), b oslona, s sila, h leczenie, kl kolce; na gracza: st strach, wy wylom, og ogien, ze kradnie energie. an animacja w animacje.js, boom ginie po ataku, kk wyrzuca karty z talii gracza, wez przyzywa pomocnika, ssie leczy go zadanymi obrazeniami, prz omija oslone. r: m slugus, w zwykly, e elita, b boss, z zlodziej */
const WROGOWIE = {
  szczypek:  { n: 'Szczypek', hp: 34, r: 'w', z: [{ a: 8, an: 'szczypce' }, { a: 5, n: 2, an: 'szczypce' }, { b: 6, a: 5, an: 'piach' }] },
  meduza:    { n: 'Meduza', hp: 33, r: 'w', z: [{ a: 4, n: 2, an: 'blysk' }, { st: 1, a: 6, an: 'parzydelka' }, { h: 6, a: 5, an: 'blysk' }] },
  rozdymka:  { n: 'Rozdymka', hp: 36, r: 'w', z: [{ kl: 1, b: 5 }, { a: 4, n: 3, an: 'kolce' }, { a: 12, an: 'balon' }] },
  korsarka:  { n: 'Zielona Korsarka', hp: 40, r: 'w', z: [{ a: 9, an: 'szabla' }, { wy: 2, a: 5, an: 'strzal' }, { a: 12, an: 'skok' }] },
  zolw:      { n: 'Żółw Armatni', hp: 40, r: 'w', z: [{ b: 9, a: 4, an: 'taranuje' }, { a: 12, an: 'dzialo' }, { b: 5, a: 7, an: 'toczy' }] },
  zjawa:     { n: 'Zjawa', hp: 38, r: 'w', z: [{ a: 9, an: 'przenika' }, { ze: 1, a: 5, an: 'krzyk' }, { st: 1, a: 8, an: 'lancuch' }] },
  bosman:    { n: 'Kościany Bosman', hp: 44, r: 'w', z: [{ st: 2, a: 5, an: 'czaszka' }, { a: 11, an: 'szabla' }, { a: 8, b: 5, an: 'kosc' }, { s: 2, b: 6 }] },
  zarlacz:   { n: 'Żarłacz', hp: 68, r: 'e', z: [{ a: 12, an: 'gryzie' }, { s: 2, b: 6 }, { a: 6, n: 2, an: 'fala' }, { a: 14, an: 'polyka' }] },
  kraken:    { n: 'Kraken', hp: 74, r: 'e', z: [{ a: 4, n: 3, an: 'macki' }, { st: 2, a: 8, an: 'atrament' }, { b: 10, s: 2 }, { a: 15, an: 'miazdzy' }] },
  mimik:     { n: 'Kufer Mimik', hp: 70, r: 'e', z: [{ a: 4, n: 3, an: 'monety' }, { wy: 2, a: 8, an: 'jezyk' }, { b: 12, s: 1 }, { a: 14, an: 'gryzie' }] },
  totem:     { n: 'Gniewny Totem', hp: 72, r: 'e', z: [{ og: 4, a: 5, an: 'ogien' }, { a: 12, an: 'promien' }, { b: 9, s: 2 }, { a: 5, n: 3, an: 'kamienie' }] },
  krabmiral: { n: 'Krabmirał', hp: 100, r: 'b', z: [{ a: 11, an: 'szczypce' }, { b: 12, s: 1 }, { a: 5, n: 3, an: 'dzialo' }, { wy: 2, st: 1, a: 6, an: 'piach' }, { a: 20, an: 'szarza' }] },
  waz:       { n: 'Wąż Morski', hp: 106, r: 'b', z: [{ a: 12, an: 'gryzie' }, { wy: 2, a: 8, an: 'fala' }, { a: 6, n: 3, an: 'ogon' }, { b: 12, h: 7 }, { a: 21, an: 'polyka' }] },
  widmo:     { n: 'Admirał Widmo', hp: 110, r: 'b', z: [{ ze: 1, a: 9, an: 'czaszka' }, { a: 6, n: 2, an: 'szabla' }, { b: 12, s: 1 }, { og: 4, a: 7, an: 'ognik' }, { a: 20, an: 'przenika' }] },
  malpa:     { n: 'Małpa Złodziejka', hp: 37, r: 'w', z: [{ a: 4, n: 2, an: 'banany' }, { ze: 1, a: 6, an: 'lapie' }, { a: 11, an: 'skok' }] },
  rekin:     { n: 'Młot Rekin', hp: 44, r: 'w', z: [{ a: 10, an: 'kotwica' }, { s: 1, b: 7 }, { a: 13, an: 'gryzie' }] },
  beczkowa:  { n: 'Ośmiornica z Beczki', hp: 40, r: 'w', z: [{ a: 3, n: 3, an: 'macki' }, { st: 2, a: 5, an: 'atrament' }, { b: 10, kl: 1 }] },
  nurek:     { n: 'Zatopiony Nurek', hp: 42, r: 'w', z: [{ a: 9, an: 'harpunuje' }, { b: 8, a: 4, an: 'babelki' }, { wy: 2, a: 6, an: 'harpunuje' }] },
  pelikan:   { n: 'Pelikan Bombowiec', hp: 38, r: 'w', z: [{ a: 10, an: 'zrzut' }, { a: 3, n: 3, an: 'piora' }, { st: 1, a: 7, an: 'pikuje' }] },
  kuk:       { n: 'Wściekły Kuk', hp: 42, r: 'w', z: [{ a: 11, an: 'tasak' }, { h: 5, b: 4 }, { og: 4, a: 5, an: 'patelnia' }] },
  pustelnik: { n: 'Krab Pustelnik', hp: 36, r: 'w', z: [{ b: 11 }, { a: 5, n: 2, an: 'szczypce' }, { a: 13, an: 'taranuje' }] },
  murena:    { n: 'Murena z Amfory', hp: 38, r: 'w', z: [{ a: 11, an: 'gryzie' }, { b: 6, s: 1 }, { a: 7, kk: 2, an: 'gryzie' }] },
  homar:     { n: 'Homar Gladiator', hp: 72, r: 'e', z: [{ b: 12, kl: 1 }, { a: 6, n: 2, an: 'szczypce' }, { s: 2, b: 6 }, { a: 15, an: 'szarza' }] },
  mumia:     { n: 'Mumia Admirała', hp: 70, r: 'e', z: [{ wy: 2, a: 6, an: 'bandaze' }, { a: 12, an: 'piesci' }, { kk: 3, a: 5, an: 'bandaze' }, { a: 5, n: 3, an: 'bandaze' }] },
  szop:      { n: 'Szop Złodziej', hp: 36, r: 'z', z: [{ a: 6, an: 'lapie' }, { b: 7, a: 4, an: 'szabla' }, { a: 4, n: 2, an: 'szabla' }] },
  piranka:   { n: 'Pirania', hp: 14, r: 'm', z: [{ a: 3, n: 2, an: 'gryzie' }, { a: 4, kk: 1, an: 'gryzie' }] },
  krabik:    { n: 'Krabik', hp: 17, r: 'm', z: [{ a: 5, an: 'szczypce' }, { b: 4, a: 3, an: 'piach' }] },
  szczur:    { n: 'Szczur Okrętowy', hp: 16, r: 'm', z: [{ a: 5, an: 'szabla' }, { a: 3, n: 2, an: 'szabla' }] },
  papugon:   { n: 'Papugon', hp: 14, r: 'm', z: [{ a: 2, n: 3, an: 'piora' }, { a: 5, st: 1, an: 'pikuje' }] },
  bombik:    { n: 'Bombik', hp: 15, r: 'm', start: 0, z: [{ b: 3, an: 'syczy' }, { b: 3, an: 'syczy' }, { a: 15, boom: 1, an: 'samobomba' }] },
  duszek:    { n: 'Duszek', hp: 13, r: 'm', z: [{ a: 5, an: 'krzyk' }, { a: 3, wy: 1, an: 'przenika' }, { a: 3, lw: 4, an: 'ognik' }] },
  golem:     { n: 'Golem z Rafy', hp: 74, r: 'e', z: [{ b: 14, kl: 1 }, { a: 11, an: 'piesci' }, { a: 5, n: 3, an: 'kamienie' }, { a: 14, an: 'piesci' }] },
  wiedzma:   { n: 'Wiedźma Morska', hp: 62, r: 'e', z: [{ wez: 'duszek' }, { a: 9, wy: 2, an: 'urok' }, { og: 5, a: 5, an: 'ognik' }, { a: 13, an: 'urok' }] },
  krolowa:   { n: 'Królowa Meduz', hp: 88, r: 'b', z: [{ a: 4, n: 3, an: 'blysk' }, { wez: 'duszek' }, { st: 2, wy: 1, a: 7, an: 'parzydelka' }, { b: 10, h: 6 }, { a: 18, an: 'burza' }] },
  zelazny:   { n: 'Żelazna Broda', hp: 100, r: 'b', z: [{ a: 13, an: 'szabla' }, { b: 14, s: 1 }, { a: 4, n: 4, an: 'ramie' }, { wez: 'szczur' }, { a: 22, an: 'skok' }] },
  krokodyl:  { n: 'Krokodyl Kaper', hp: 42, r: 'w', z: [{ a: 11, an: 'klapie' }, { s: 1, b: 7 }, { a: 13, an: 'mlynek' }] },
  konik:     { n: 'Konik Huzar', hp: 37, r: 'w', z: [{ a: 7, prz: 1, an: 'lanca' }, { b: 9, a: 4, an: 'tarczuje' }, { a: 5, n: 2, an: 'lanca' }] },
  wegorz:    { n: 'Węgorz Burzowy', hp: 36, r: 'w', z: [{ a: 3, n: 3, an: 'prad' }, { ze: 1, a: 6, an: 'porazenie' }, { a: 11, an: 'gryzie' }] },
  kalmar:    { n: 'Kalmar Strzelec', hp: 38, r: 'w', z: [{ a: 3, n: 4, an: 'rewolwery' }, { st: 2, a: 5, an: 'atrament' }, { wy: 1, a: 8, an: 'rewolwery' }] },
  kaktus:    { n: 'Kaktus Desperado', hp: 40, r: 'w', z: [{ kl: 2, b: 5 }, { a: 3, n: 4, an: 'igly' }, { a: 11, an: 'przytula' }] },
  armata:    { n: 'Nawiedzone Działo', hp: 40, r: 'w', z: [{ a: 13, an: 'wystrzal' }, { b: 8, s: 1 }, { og: 3, a: 6, an: 'ognistakula' }] },
  mors:      { n: 'Mors Wiking', hp: 74, r: 'e', z: [{ a: 12, an: 'mlotlodu' }, { b: 12, s: 1 }, { ze: 1, a: 7, an: 'sniezka' }, { a: 7, n: 2, an: 'kly' }] },
  roslina:   { n: 'Ludojad', hp: 68, r: 'e', z: [{ a: 9, ssie: 1, an: 'pnacza' }, { wy: 2, st: 1, a: 4, an: 'pylek' }, { b: 9, h: 7 }, { a: 15, an: 'klapa' }] },
  gwiazda:   { n: 'Rozgwiazda', hp: 16, r: 'm', z: [{ a: 5, an: 'wiruje' }, { b: 4, a: 3, an: 'wiruje' }] },
  mewa:      { n: 'Wredna Mewa', hp: 13, r: 'm', z: [{ a: 4, kk: 1, an: 'porywa' }, { a: 3, st: 1, an: 'guano' }] },
  czacha:    { n: 'Skacząca Czacha', hp: 15, r: 'm', z: [{ a: 5, an: 'kapie' }, { a: 3, og: 2, an: 'swieczka' }] },
  ropuch:    { n: 'Król Ropuch', hp: 104, r: 'b', z: [{ a: 10, ssie: 1, an: 'jezorem' }, { wez: 'gwiazda' }, { a: 4, n: 3, an: 'banie' }, { b: 12, s: 2 }, { a: 19, an: 'plaska' }] },
  hydra:     { n: 'Hydra', hp: 98, r: 'b', z: [{ a: 6, n: 3, an: 'trzyglowy' }, { og: 4, a: 7, an: 'trojoddech' }, { b: 10, h: 9 }, { wy: 2, a: 8, an: 'ogon' }, { a: 19, an: 'splot' }] },
  smok:      { n: 'Kościany Smok', hp: 98, r: 'b', z: [{ a: 12, an: 'pazury' }, { og: 4, a: 7, an: 'zielonyogien' }, { wez: 'czacha' }, { b: 10, s: 1 }, { a: 18, an: 'nalot' }] },
  statekw:   { n: 'Statek Widmo', hp: 102, r: 'b', z: [{ a: 5, n: 3, an: 'burty' }, { wez: 'duszek' }, { og: 3, a: 7, an: 'ognik' }, { b: 12, s: 1 }, { a: 20, an: 'taranem' }] }
};

/* wezly rejsu odpowiadaja wyspom na mapie; t: walka, skarb, odpoczynek, elita, zdarzenie, boss */
const RZEDY = [[0], [1, 2], [3, 4], [5, 6], [7]];
const WEZLY = ['walka', 'walka', 'skarb', 'odpoczynek', 'walka', 'elita', 'zdarzenie', 'boss'];

/* misje: inny cel walki. pogoda: dodatkowa zasada. lup = mnoznik nagrody */
const MISJE = {
  przetrwaj: { n: 'Oblężenie', o: 'Przetrwaj 5 tur. Na miejsce pokonanych przychodzą następni.', ile: 5, lup: 1.5 },
  zlodziej: { n: 'Łap złodzieja!', o: 'Ma 4 tury, potem ucieka z łupem. Jeśli zdążysz, zabierasz mu worek złota.', ile: 4, lup: 1.9 },
  fale: { n: 'Zasadzka', o: 'Trzy fale wrogów, jedna po drugiej. Oszczędzaj karty.', lup: 1.6 }
};
const POGODA = {
  burza: { n: 'Burza', o: 'Co turę piorun uderza w kogoś na plaży. W Ciebie też może.', lup: 1.15 },
  przyplyw: { n: 'Przypływ', o: 'Zaczynasz z 1 butelką rumu więcej, ale wrogowie mają więcej życia.', lup: 1.1 },
  noc: { n: 'Noc', o: 'Nie widać, co zrobi wróg, za to łup jest większy.', lup: 1.35 }
};

/* znak rejsu: jedna zasada na caly rejs; zawsze cos za cos */
const ZNAKI = {
  sztorm: { n: 'Sztormowe wody', o: 'Wrogowie mają 12% więcej życia, ale skrzynia z tego rejsu będzie lepsza.', i: 'piorun' },
  wiatr: { n: 'Pomyślny wiatr', o: 'W każdej walce zaczynasz z 1 butelką rumu więcej. Łup mniejszy o 15%.', i: 'fala' },
  mgla: { n: 'Gęsta mgła', o: 'W żadnej walce nie widać, co zrobi wróg. Za to łup większy o 20%.', i: 'ksiezyc' },
  klatwa: { n: 'Przeklęta mapa', o: 'Każdą walkę zaczynasz z 3 życia mniej. Za każdą wygraną dostajesz perłę.', i: 'czasz' },
  lawica: { n: 'Ławica ryb', o: 'Po każdej wygranej walce załoga łowi ryby: +5 życia. Na tym rejsie nie ma kupca.', i: 'serce' } };
const WIDMO = ['zjawa', 'duszek', 'zjawa']; // statek-widmo: rzadkie spotkanie zamiast nieznanej wyspy
const ZDARZENIA = [
  { n: 'Syrena na skale', o: 'Śpiewa tak pięknie, że załoga puszcza wiosła. Wskazuje na błyszczącą głębinę.', w: [
    { t: 'Nurkuj po skarb', o: 'Tracisz 9 życia, zyskujesz talizman', f: { hp: -9, tal: 1 } }, { t: 'Zatkaj uszy woskiem', o: 'Zyskujesz 2 perły z muszli na brzegu', f: { p: 2 } }] },
  { n: 'Rozbitek na beczce', o: 'Macha kapeluszem i przysięga, że umie strzelać z każdego działa.', w: [
    { t: 'Zabierz go na pokład', o: 'Płacisz 30 złota z łupu, wybierasz kartę', f: { g: -30, karta: 1 } }, { t: 'Rzuć mu linę i płyń dalej', o: 'Oddaje Ci zapasy: +12 życia', f: { hp: 12 } }] },
  { n: 'Kości starego Morgana', o: 'Duch przy stoliku z beczki potrząsa kubkiem. „Podwójnie albo nic, kapitanie?”', w: [
    { t: 'Zagraj', o: 'Połowa szans: +90 złota albo strata 12 życia', f: { los: [{ g: 90 }, { hp: -12 }] } }, { t: 'Grzecznie odmów', o: 'Duch szanuje rozsądek: +25 doświadczenia', f: { xp: 25 } }] },
  { n: 'Kowal z wraku', o: 'Rozpalił palenisko w połowie statku i nuci. Druga połowa leży na dnie.', w: [
    { t: 'Daj mu broń do naostrzenia', o: 'Płacisz 35 złota z łupu, losowa karta z talii zostaje ulepszona', f: { g: -35, ul: 1 } }, { t: 'Zabierz deski', o: '+60 drewna', f: { d: 60 } }] },
  { n: 'Ołtarz Posejdona', o: 'Fala obmywa kamień, na którym ktoś wyrył znak Twojej profesji.', w: [
    { t: 'Upuść kroplę krwi', o: 'Tracisz 10 życia, wybierasz jedną z kart swojej klasy', f: { hp: -10, karta: 2 } }, { t: 'Złóż pokłon', o: '+15 życia', f: { hp: 15 } }] },
  { n: 'Siłacz z tawerny', o: '„Na rękę, kapitanie! Stawiam sakiewkę!” Cała tawerna już się schodzi.', w: [
    { t: 'Siłuj się', o: 'Udaje się przy Sile 2 lub więcej: +110 złota. Inaczej tracisz 8 życia', f: { proba: ['sila', 2, { g: 110 }, { hp: -8 }] } }, { t: 'Postaw mu kolejkę', o: 'Płacisz 15 złota z łupu: +40 doświadczenia', f: { g: -15, xp: 40 } }] },
  { n: 'Beczka bez dna', o: 'Im dłużej pijesz, tym więcej w niej jest. Medyk kręci głową.', w: [
    { t: 'Pij do dna', o: 'Pół na pół: +25 życia albo strata 8 życia', f: { los: [{ hp: 25 }, { hp: -8 }] } }, { t: 'Sprzedaj ją w porcie', o: '+45 złota', f: { g: 45 } }] }
];
const CELE = [
  { id: 'tartak', o: 'Zbuduj Tartak', t: s => s.b.tartak >= 1, n: [30, 20, 0] },
  { id: 'w1', o: 'Wygraj pierwszą walkę', t: s => s.stat.w >= 1, n: [40, 40, 0] },
  { id: 'dom1', o: 'Postaw pierwszy domek', t: s => s.b.dom1 >= 1, n: [40, 40, 0] },
  { id: 'pod1', o: 'Napadnij na wrogą wyspę i zdobądź ją', t: s => podbite(s) >= 1, n: [80, 80, 2] },
  { id: 'kosz', o: 'Zbuduj Koszary', t: s => s.b.koszary >= 1, n: [80, 60, 2] },
  { id: 'farma', o: 'Załóż Farmę, żeby było co jeść', t: s => s.b.farma >= 1, n: [35, 40, 0] },
  { id: 'studnia', o: 'Wykop Studnię', t: s => s.b.studnia >= 1, n: [50, 40, 1] },
  { id: 'kuznia', o: 'Zbuduj Kuźnię', t: s => s.b.kuznia >= 1, n: [40, 20, 1] },
  { id: 'ul', o: 'Ulepsz jedną kartę w talii', t: s => s.stat.u >= 1, n: [30, 40, 1] },
  { id: 'pkt', o: 'Rozdaj punkt rozwoju kapitana', t: s => s.sila + s.garda + s.serce >= 1, n: [40, 40, 0] },
  { id: 'praca', o: 'Wyślij mieszkańca do pracy', t: s => zajeci(s) >= 1, n: [30, 30, 1] },
  { id: 'tawerna', o: 'Zbuduj Tawernę', t: s => s.b.tawerna >= 1, n: [50, 30, 1] },
  { id: 'bk', o: 'Pokonaj władcę Wód Kraba', t: s => s.stat.b >= 1, n: [80, 80, 3] },
  { id: 'tw2', o: 'Rozbuduj Twierdzę do poziomu 2', t: s => s.b.twierdza >= 2, n: [80, 60, 2] },
  { id: 'kraw', o: 'Zbuduj Krawca i zmień wygląd kapitana', t: s => s.b.krawiec >= 1, n: [50, 40, 1] },
  { id: 'akad', o: 'Zbuduj Akademię', t: s => s.b.akademia >= 1, n: [60, 60, 2] },
  { id: 'zwie', o: 'Zbuduj Zwierzyniec', t: s => s.b.zwierzyniec >= 1, n: [100, 100, 3] },
  { id: 'ob1', o: 'Odeprzyj napad piratów', t: s => (s.stat.ob || 0) >= 1, n: [80, 80, 2] },
  { id: 'cies', o: 'Wybuduj chatę drugiemu budowniczemu', t: s => ileC(s) >= 2, n: [100, 100, 4] },
  { id: 'l5', o: 'Niech na wyspie zamieszka 5 osób', t: s => s.lud >= 5, n: [80, 80, 2] },
  { id: 'stocz', o: 'Zbuduj Stocznię', t: s => s.b.stocznia >= 1, n: [60, 80, 2] },
  { id: 'wyp', o: 'Odbierz łupy z wyprawy załogi', t: s => (s.stat.wy || 0) >= 1, n: [80, 60, 2] },
  { id: 'bw', o: 'Pokonaj władcę Wód Węża', t: s => s.max >= 3, n: [150, 120, 4] },
  { id: 'tw3', o: 'Rozbuduj Twierdzę do poziomu 3', t: s => s.b.twierdza >= 3, n: [150, 150, 5] },
  { id: 'wars', o: 'Zbuduj Warsztat', t: s => s.b.warsztat >= 1, n: [180, 180, 5] },
  { id: 'l14', o: 'Niech na wyspie zamieszka 14 osób', t: s => s.lud >= 14, n: [200, 200, 5] },
  { id: 'bwi', o: 'Pokonaj władcę Wód Widma', t: s => s.max >= 4, n: [300, 300, 10] },
  { id: 'tw4', o: 'Rozbuduj Twierdzę do poziomu 4', t: s => s.b.twierdza >= 4, n: [300, 300, 10] },
  { id: 'l30', o: 'Niech na wyspie zamieszka 30 osób', t: s => s.lud >= 30, n: [500, 500, 12] },
  { id: 'tw5', o: 'Rozbuduj Twierdzę do poziomu 5', t: s => s.b.twierdza >= 5, n: [600, 600, 20] },
  { id: 'l48', o: 'Zapełnij wszystkie domki: 48 mieszkańców', t: s => s.lud >= 48, n: [1500, 1500, 40] }
];

const los = a => a[Math.random() * a.length | 0];
const tasuj = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TALIA_MIN = 10, TALIA_MAX = 30;

const podbite = s => Object.values(s.arch).filter(a => a.g > 0).length;
function nowa() {
  let id = 1; const karty = [];
  for (const [k, n] of [['ciecie', 5], ['kotwica', 4], ['hak', 1]]) for (let i = 0; i < n; i++) karty.push({ id: id++, k, u: 0, t: 1 });
  return migruj({ v: 1, wer3: 1, g: 130, d: 90, p: 0, b: { twierdza: 1, kuznia: 0, tawerna: 0, bateria: 0, skarbiec: 0, tartak: 0 }, zb: { tartak: Date.now(), skarbiec: Date.now() },
    lvl: 1, xp: 0, pkt: 0, sila: 0, garda: 0, serce: 0, karty, nid: id, tal: [], noszone: [], max: 1, rejs: null, cel: 0, stat: { w: 0, b: 0, u: 0 }, glos: 1 });
}
const maxHp = (s, obr) => Math.max(10, 40 + 10 * s.b.twierdza + 6 * s.serce + (zasady(s, obr).hp || 0));
const xpDo = l => 35 + 25 * (l - 1);
function dodajXp(s, x) { s.xp += x; let a = 0; while (s.xp >= xpDo(s.lvl)) { s.xp -= xpDo(s.lvl); s.lvl++; s.pkt++; a++; } return a; }
const stac = (s, k) => s.g >= k[0] && s.d >= k[1] && s.p >= k[2] && (s.bur || 0) >= (k[3] || 0);
function plac(s, k) { s.g -= k[0]; s.d -= k[1]; s.p -= k[2]; if (k[3]) s.bur -= k[3]; }
/* ---------- osada: budowniczowie, mieszkancy, wyprawy ---------- */
/* sekundy budowy: poziom 1 to chwila, 5 to prawie doba; mnozy je waga budynku (sek / 40) */
const CZASY = [0, 20, 300, 2700, 14400, 43200, 86400, 129600], GODZ = 3600000;
const czasB = (b, l) => Math.round(CZASY[l] * BUDYNKI[b].sek / 40) * 1000;
const perlyZa = ms => ms <= 15000 ? 0 : Math.max(1, Math.ceil(Math.pow(ms / 60000, .72) / 3.2)); // ostatnie sekundy gratis
const JE = 6, PODATEK = 7, PODATEK_H = 4; // mieszkaniec: zjada i wypija na godzine, placi na godzine, sakiewka na tyle godzin
const wBud = (s, b) => s.bud.find(q => q.b === b), ileC = s => 1 + s.b.chata2 + s.b.chata3, wolniC = s => ileC(s) - s.bud.length, maxB = b => BUDYNKI[b].koszt.length - 1;
const miejsca = s => DOMY.reduce((a, b) => a + [0, 2, 4, 6, 9, 12, 15, 18][s.b[b]], 0), poj = s => [80, 200, 340, 560, 880, 1400, 2000, 2800][s.b.magazyn];
const zajeci = s => PRACA.reduce((a, b) => a + (s.pr[b] || 0), 0), naMorzu = s => s.wyp ? s.wyp.z : 0, wolniM = s => Math.max(0, s.lud - zajeci(s) - naMorzu(s));
const syci = s => s.syt !== 0, premia = (s, b) => 1 + (syci(s) ? .25 * (s.pr[b] || 0) : 0);
const bilans = s => { const n = (s.lud - naMorzu(s)) * JE; return { j: Math.round([0, 30, 60, 100, 150, 220, 300, 400][s.b.farma] * premia(s, 'farma') + [0, 18, 36, 60, 90, 130, 175, 230][s.b.rybacy] * premia(s, 'rybacy')), w: [0, 36, 80, 140, 220, 330, 450, 600][s.b.studnia], n }; };
const naNowego = s => Math.min(900, 20 * (s.lud + 1)) * 1000; // co ile przyplywa nastepny mieszkaniec
function praca(s, b, d) { const p = s.pr[b] || 0; if (d > 0 && (p >= s.b[b] || !wolniM(s)) || d < 0 && !p) return false; s.zb[b] !== undefined && zbierz(s, b); s.pr[b] = p + d; return true; }
function krok(s, dt) {
  const q = bilans(s), h = dt / GODZ, P = poj(s); s.jed += q.j * h; s.wod += q.w * h; const n = q.n * h;
  if (s.lud - naMorzu(s) > 0) { const ok = s.jed >= n && s.wod >= n && (q.j > 0 || s.jed > 1) && (q.w > 0 || s.wod > 1); s.syt = ok ? 1 : 0; s.jed = Math.max(0, s.jed - n); s.wod = Math.max(0, s.wod - n); if (ok) s.pod = Math.min((s.lud) * PODATEK * PODATEK_H, s.pod + (s.lud - naMorzu(s)) * PODATEK * h); } else s.syt = s.jed > 1 && s.wod > 1 ? 1 : 0;
  s.jed = Math.min(s.jed, Math.max(P, 0)); s.wod = Math.min(s.wod, P);
  if (s.lud < miejsca(s) && s.syt) { s.lp += dt; while (s.lud < miejsca(s) && s.lp >= naNowego(s)) { s.lp -= naNowego(s); s.lud++; } } else s.lp = 0;
}
/* nadrabia czas, takze po zamknieciu gry; zwraca ukonczone budowy */
function tik(s, teraz = Date.now()) {
  const gotowe = []; if (teraz < s.tik) s.tik = teraz; if (teraz - s.tik > 14 * 24 * GODZ) s.tik = teraz - 14 * 24 * GODZ;
  const do_ = t => { while (s.tik < t) { const dt = Math.min(60000, t - s.tik); krok(s, dt); s.tik += dt; } };
  for (const q of s.bud.filter(q => q.do <= teraz).sort((a, b) => a.do - b.do)) { do_(q.do); skoncz(s, q, q.do); gotowe.push(q.b); }
  do_(teraz); API.wojsko && API.wojsko(s, teraz); napady(s, teraz); return gotowe;
}
function skoncz(s, q, t = Date.now()) { if (q.o) { const o = s.ob.find(x => x.i === q.o); if (o) o.l++; s.bud = s.bud.filter(x => x !== q); return; } if (s.zb[q.b] !== undefined) { if (s.b[q.b]) zbierz(s, q.b, t); s.zb[q.b] = t; } s.b[q.b]++; s.bud = s.bud.filter(x => x !== q);
  if (q.b === 'koszary' && s.b.koszary === 1 && !s.och && s.woj) { s.och = 1; s.woj.majtek = (s.woj.majtek || 0) + 6; s.woj.strzelec = (s.woj.strzelec || 0) + 3; } } // pierwsi ochotnicy: starcza na Palmowa Lache; to samo pole och, co darmowy napad w podboj.js
function czemuNie(s, b) { // przeszkody inne niz surowce i cieśle
  const B = BUDYNKI[b], l = s.b[b]; if (!B.koszt[l + 1]) return 'Najwyższy poziom'; if (wBud(s, b)) return 'Budowa trwa'; if ((B.od || 1) > s.b.twierdza) return `Najpierw Twierdza na poziomie ${B.od}`; if (b !== 'twierdza' && l + 1 > s.b.twierdza) return `Najpierw Twierdza na poziomie ${l + 1}`;
  if (B.lud && s.lud < B.lud[l + 1]) return `Potrzeba ${B.lud[l + 1]} mieszkańców, masz ${s.lud}`; return ''; }
function mozna(s, b) { // '' gdy mozna, inaczej powod
  return czemuNie(s, b) || (stac(s, BUDYNKI[b].koszt[s.b[b] + 1]) ? wolniC(s) > 0 ? '' : 'Wszyscy budowniczowie są zajęci' : 'Za mało surowców'); }
/* ---------- wyspa na kratki: kazdy budynek zajmuje prostokat kratek, gracz stawia go, gdzie chce ---------- */
const STYLE = { z: { n: 'Zatoka', o: 'Klasyczny, kolorowy port' }, b: { n: 'Królewski', o: 'Białe mury, błękitne dachy i złoto' }, u: { n: 'Upiorny', o: 'Krzywe deski, kości i zielone światło' } }, ZMIANA = [50, 50, 0];
const GX = 28, GY = 24, OBSZ = [1, 1, 27, 23]; // cala siatka z plaza; budowac wolno w owalu trawy wewnatrz OBSZ (x0, y0, x1, y1)
const budT = (x, y) => Math.hypot((x - 13.5) / 13, (11.5 - y) / 11) <= 1; // kratka trawy, ten sam owal co na obrazku (runda11.py)
const ROZM = { twierdza: [3, 3], farma: [4, 3], stocznia: [3, 3] };
for (const b of ['krawiec', 'straznica', 'studnia', 'wrozka', 'latarnia', 'dom1', 'dom2', 'dom3', 'dom4', 'ciesle', 'chata2', 'chata3']) ROZM[b] = [2, 2];
/* obrony: mozna ich postawic kilka; lim to limit dla poziomu Twierdzy, k koszt poziomu 1 (dalej rosnie), sek waga czasu budowy */
const OBRONY = {
  armata: { n: 'Armata', o: 'Strzela ciężkimi kulami do wszystkiego, co chodzi po ziemi.', r: [2, 2], od: 1, lim: [0, 1, 2, 2, 3, 3, 4, 5], k: [90, 70, 0], sek: 30, b: 'armata' },
  wieza: { n: 'Wieża strzelca', o: 'Na górze siedzi strzelec z muszkietem. Trafia daleko, także papugi i balony.', r: [2, 2], od: 2, lim: [0, 0, 1, 2, 2, 3, 3, 4], k: [110, 90, 0], sek: 32, b: 'wieza' },
  mozdz: { n: 'Moździerz', o: 'Rzuca bombę wysoko i daleko. Rozbija całe grupy, ale z bliska nie trafi.', r: [2, 2], od: 3, lim: [0, 0, 0, 1, 1, 2, 2, 3], k: [160, 140, 0], sek: 36, b: 'mozdz' },
  balista: { n: 'Balista', o: 'Harpun przebija największego napastnika na wylot.', r: [2, 2], od: 4, lim: [0, 0, 0, 0, 1, 1, 2, 2], k: [220, 200, 0], sek: 40, b: 'balista' },
  kociol: { n: 'Kocioł ognia', o: 'Pluje ogniem z bliska. Parzy każdego, kto się zbliży.', r: [2, 2], od: 5, lim: [0, 0, 0, 0, 0, 1, 1, 2], k: [280, 260, 0], sek: 42, b: 'miotacz' },
  mina: { n: 'Mina', o: 'Ukryta w piasku. Wybucha pod stopami napastników. Widzisz ją tylko Ty.', r: [1, 1], od: 2, lim: [0, 0, 2, 3, 4, 5, 6, 7], k: [50, 20, 0], sek: 10, pul: 1, b: 'mina' },
  siec: { n: 'Sieć', o: 'Ukryta pułapka. Kto w nią wejdzie, stoi kilka sekund w miejscu.', r: [1, 1], od: 3, lim: [0, 0, 0, 2, 3, 4, 4, 5], k: [60, 50, 0], sek: 10, pul: 1, b: 'siec' },
  mur: { n: 'Mur', o: 'Zatrzymuje napastników. Kto chce przejść, musi go rozbić albo obejść. Stawia się od razu, bez budowniczego.', r: [1, 1], od: 1, lim: [0, 15, 30, 50, 75, 100, 125, 150], k: [20, 30, 0], b: 'mur' }
};
const MNOZ = [0, 1, 2, 3.6, 6.4, 11, 19, 32]; // koszt poziomu wzgledem poziomu 1
const kosztO = (k, l) => { const q = OBRONY[k].k; return q.map((v, i) => i === 2 ? 0 : Math.round(v * MNOZ[l] / 10) * 10); };
const czasO = (k, l) => k === 'mur' ? 0 : Math.round(CZASY[l] * OBRONY[k].sek / 40) * 1000;
const rozm = k => ROZM[k] || (OBRONY[k] && OBRONY[k].r) || [3, 2];
const ileO = (s, k) => s.ob.filter(o => o.k === k).length, limitO = (s, k) => OBRONY[k].lim[s.b.twierdza] || 0;
/* kto zajmuje kratki: nazwa budynku albo numer obrony */
function mapaZaj(s, bez) {
  const m = Array(GX * GY).fill(null), daj = (kto, k, x, y) => { if (kto === bez) return; const [w, h] = rozm(k); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (x + i < GX && y + j < GY) m[(y + j) * GX + x + i] = kto; };
  for (const b in s.poz) daj(b, b, ...s.poz[b]); for (const o of s.ob) daj(o.i, o.k, o.x, o.y); return m; }
function wolneM(s, k, x, y, bez, m = mapaZaj(s, bez)) {
  const [w, h] = rozm(k); if (x < OBSZ[0] || y < OBSZ[1] || x + w > OBSZ[2] || y + h > OBSZ[3]) return false;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (m[(y + j) * GX + x + i] !== null || !budT(x + i, y + j)) return false; return true; }
function szukajM(s, k, pref, bez) { // najpierw wskazane miejsce, potem najblizsze srodka z kratka odstepu, na koniec byle jakie
  const m = mapaZaj(s, bez), [w, h] = rozm(k); if (pref && wolneM(s, k, pref[0], pref[1], bez, m)) return pref;
  const c = pref || [14 - (w >> 1), 12 - (h >> 1)], L = []; for (let y = OBSZ[1]; y <= OBSZ[3] - h; y++) for (let x = OBSZ[0]; x <= OBSZ[2] - w; x++) L.push([Math.hypot(x - c[0], (y - c[1]) * 1.2), x, y]); L.sort((a, b) => a[0] - b[0]);
  const luz = (x, y) => { for (let i = -1; i <= w; i++) for (let j = -1; j <= h; j++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < GX && b < GY && m[b * GX + a] !== null) return false; } return true; };
  for (const p of [luz, () => true]) for (const [, x, y] of L) if (wolneM(s, k, x, y, bez, m) && p(x, y)) return [x, y]; return null; }
/* domyslne miejsca: dawne dzialki przeliczone na kratki, zeby stare zapisy wygladaly znajomo */
const WIERSZE = [[5.5, [-6.1, -3.1, 0, 3.1, 6.1]], [2.35, [-7.75, -4.75, -1.8, 1.8, 4.75, 7.75]], [-.85, [-8, -4.9, -1.8, 1.8, 4.9, 8]], [-4.15, [-7.75, -4.8, -1.8, 1.8, 4.8, 7.75]], [-7.2, [-6, -3, 3, 6]]], DZIALKI = [].concat(...WIERSZE.map(([y, xs]) => xs.map(x => [x, y])));
const UKLAD = { twierdza: 2, wrozka: 1, dom3: 0, magazyn: 3, latarnia: 4, farma: 5, dom1: 6, tawerna: 7, kuznia: 8, plac: 9, dom4: 10, studnia: 11, zwierzyniec: 12, tartak: 13, akademia: 19, krawiec: 26, skarbiec: 14, bateria: 15, warsztat: 16, rybacy: 17, dom2: 18, ciesle: 20, chata2: 21, stocznia: 22, straznica: 23, koszary: 24, chata3: 25 };
const naKratke = (b, i) => { const p = DZIALKI[i]; if (!p) return null; const [w, h] = rozm(b); return [Math.round(p[0] + 14 - w / 2), Math.round(12 - p[1] - h / 2)]; };
function ustawNa(s, b, i = UKLAD[b]) { if (s.poz[b]) return s.poz[b]; const p = szukajM(s, b, naKratke(b, i)); if (p) s.poz[b] = p; return p; }
/* kratka na ladzie: ten sam ksztalt wyspy co na obrazku (runda11.py, h11) */
const ladT = (x, y) => Math.hypot((x - 13.5) / 15.6, (11.5 - y) / 13.6) < .955;
function przesun(s, kto, x, y) {
  if (typeof kto === 'number') { const o = s.ob.find(q => q.i === kto); if (!o || !wolneM(s, o.k, x, y, kto)) return false; o.x = x; o.y = y; return true; }
  if (!s.poz[kto] || !wolneM(s, kto, x, y, kto)) return false; s.poz[kto] = [x, y]; return true; }
const styl = (s, b) => STYLE[s.sty[b]] ? s.sty[b] : 'z';
const doPostawienia = s => Object.keys(BUDYNKI).filter(b => !s.b[b] && !s.poz[b] && (!BUDYNKI[b].dom || DOMY.find(d => !s.b[d] && !s.poz[d]) === b) && (b !== 'chata3' || s.poz.chata2));
function przebuduj(s, b, st) { if (!STYLE[st] || styl(s, b) === st || !s.poz[b] || !stac(s, ZMIANA)) return false; plac(s, ZMIANA); s.sty[b] = st; return true; }
function buduj(s, b, teraz = Date.now(), na, st) {
  if (mozna(s, b) || na && !s.poz[b] && !wolneM(s, b, na[0], na[1])) return false;
  if (!s.poz[b]) { if (na) s.poz[b] = [na[0], na[1]]; else if (!ustawNa(s, b)) return false; if (STYLE[st]) s.sty[b] = st; }
  tik(s, teraz); plac(s, BUDYNKI[b].koszt[s.b[b] + 1]); s.bud.push({ b, od: teraz, do: teraz + czasB(b, s.b[b] + 1) }); dzien(s, 'buduj', 1, teraz); return true; }
function czemuNieO(s, k) { const O = OBRONY[k]; if (O.od > s.b.twierdza) return `Najpierw Twierdza na poziomie ${O.od}`; if (ileO(s, k) >= limitO(s, k)) return `Na tym poziomie Twierdzy najwyżej ${limitO(s, k)}`; if (!stac(s, kosztO(k, 1))) return 'Za mało surowców'; return k !== 'mur' && wolniC(s) <= 0 ? 'Wszyscy budowniczowie są zajęci' : ''; }
function budujO(s, k, x, y, teraz = Date.now()) {
  if (czemuNieO(s, k) || !wolneM(s, k, x, y)) return null; tik(s, teraz); plac(s, kosztO(k, 1)); const o = { i: s.oid++, k, x, y, l: k === 'mur' ? 1 : 0 }; s.ob.push(o);
  if (k !== 'mur') { s.bud.push({ b: 'o' + o.i, o: o.i, od: teraz, do: teraz + czasO(k, 1) }); dzien(s, 'buduj', 1, teraz); } return o; }
function czemuNieUO(s, o) { if (o.l >= MAXB) return 'Najwyższy poziom'; if (wBud(s, 'o' + o.i)) return 'Budowa trwa'; if (o.l + 1 > s.b.twierdza) return `Najpierw Twierdza na poziomie ${o.l + 1}`; if (!stac(s, kosztO(o.k, o.l + 1))) return 'Za mało surowców'; return o.k !== 'mur' && wolniC(s) <= 0 ? 'Wszyscy budowniczowie są zajęci' : ''; }
function ulepszO(s, i, teraz = Date.now()) { const o = s.ob.find(q => q.i === i); if (!o || czemuNieUO(s, o)) return false; tik(s, teraz); plac(s, kosztO(o.k, o.l + 1)); if (o.k === 'mur') o.l++; else { s.bud.push({ b: 'o' + o.i, o: o.i, od: teraz, do: teraz + czasO(o.k, o.l + 1) }); dzien(s, 'buduj', 1, teraz); } return true; }
function ulepszMury(s, l) { let n = 0; for (const o of s.ob) if (o.k === 'mur' && o.l === l && !czemuNieUO(s, o)) { plac(s, kosztO('mur', l + 1)); o.l++; n++; } return n; }
function zburzO(s, i) { const o = s.ob.find(q => q.i === i); if (!o) return false; s.ob = s.ob.filter(q => q !== o); s.bud = s.bud.filter(q => q.o !== i); return true; }
function przyspiesz(s, b, teraz = Date.now()) { const q = wBud(s, b); if (!q) return false; const p = perlyZa(q.do - teraz); if (s.p < p) return false; s.p -= p; tik(s, teraz); if (wBud(s, b)) skoncz(s, q, teraz); return true; }
function przerwij(s, b) { const q = wBud(s, b); if (!q) return false;
  if (q.o) { const o = s.ob.find(x => x.i === q.o), k = kosztO(o.k, o.l + 1); s.g += k[0] >> 1; s.d += k[1] >> 1; s.p += k[2] >> 1; s.bud = s.bud.filter(x => x !== q); if (!o.l) s.ob = s.ob.filter(x => x !== o); return true; }
  const k = BUDYNKI[b].koszt[s.b[b] + 1]; s.g += k[0] >> 1; s.d += k[1] >> 1; s.p += k[2] >> 1; s.bud = s.bud.filter(x => x !== q); if (!s.b[b]) { delete s.poz[b]; delete s.sty[b]; } return true; }
const URO = { tartak: ['d', 6, 90], skarbiec: ['g', 5, 75], rybacy: ['p', 1 / 360, 2] }; // co, ile na minute i ile sie miesci, na poziom
function urobek(s, b, teraz = Date.now()) { if (b === 'podatki') return Math.floor(s.pod); if (b === 'danina') return API.danina ? API.danina(s, teraz) : 0; const l = s.b[b], U = URO[b]; if (!l) return 0; return Math.min(Math.round(l * U[2] * (1 + .5 * s.b.magazyn)), Math.floor(Math.max(0, teraz - s.zb[b]) / 60000 * l * U[1] * premia(s, b))); }
function zbierz(s, b, t = Date.now()) { const u = urobek(s, b, t); if (!u) return 0; if (b === 'tartak' || b === 'skarbiec') dzien(s, 'zbierz', 1, t); if (b === 'podatki') { s.pod -= u; s.g += u; return u; } if (b === 'danina') { s.zb.danina = t; s.g += u; return u; } s.zb[b] = t; s[URO[b][0]] += u; return u; }

/* ---------- napady piratow: statek podplywa, gdy grasz, i czeka. Bronisz sie w walce na karty ---------- */
const NAPAD = { okno: 3 * GODZ, od: 2.2, ile: 2.6, wabik: [0, 60, 50, 40, 30, 20, 15, 10] };
const HERSZTY = ['Kulawego Zenona', 'Krwawej Maryli', 'Szczerbatego Olafa', 'Czarnej Hanki', 'Jednookiego Kuby', 'Wściekłej Baśki'];
function nowyNapad(s, t) {
  const n = Math.max(1, Math.min(3, s.max, s.b.twierdza)), mt = k => [].concat(k), male = tasuj(GRUPY.filter(g => g.length === 2)), duze = tasuj(GRUPY.filter(g => g.length === 3)), wodz = n > 1 ? los(Object.keys(WROGOWIE).filter(k => WROGOWIE[k].r === 'e')) : los(['korsarka', 'bosman', 'kuk', 'rekin', 'nurek', 'malpa']);
  s.nap = { n, od: t, do: t + NAPAD.okno, kto: los(HERSZTY), wr: [mt(male[0]), ...(n > 1 ? [mt(duze[0])] : s.stat.ob ? [mt(male[1])] : []), [wodz]] }; }
const silaA = s => Object.entries(s.woj).reduce((a, [k, n]) => a + n * (API.JEDN ? API.JEDN[k].m : 1), 0);
const garnizon = s => { const a = silaA(s); return a ? Math.min(8, 2 + (a / 7 | 0)) : 0; };
const kradna = s => { const k = .16 * (1 - .12 * s.b.straznica), m = 350 * (s.nap ? s.nap.n : 1); return { g: Math.min(m, Math.floor(s.g * k)), d: Math.min(m, Math.floor(s.d * k)) }; };
const nastepny = (s, t) => { s.nap = null; s.napT = t + (NAPAD.od + Math.random() * NAPAD.ile) * GODZ; s.napO = t; };
function napady(s, t) {
  if (s.b.twierdza < 2 || s.stat.w < 4) return; if (!s.nap && !s.napT) s.napT = t + 4 * 60000;
  if (s.nap && t >= s.nap.do) { if (API.rozegraj) samaObrona(s, t); else { const sil = silaA(s) + 4 * s.b.straznica, ok = Math.random() < Math.min(.9, sil / (14 * s.nap.n)), o = ok ? { g: 0, d: 0 } : kradna(s); s.g -= o.g; s.d -= o.d; s.napW = { ok, ...o, kto: s.nap.kto }; nastepny(s, t); } }
  else if (!s.nap && t >= s.napT) nowyNapad(s, t); }
/* wyspa broni sie sama: dziala, mury i pulapki przeciw wojsku piratow. Wynik i migawka zostaja do powtorki */
function samaObrona(s, t = Date.now()) {
  const n = s.nap; if (!n.ziarno) API.nowaMigawka(s, n); const r = API.rozegraj(s, n), k = kradna(s), f = Math.min(1, r.pr / 100 * (r.gw ? 1.25 : 1)), ok = !r.gw, o = { g: Math.floor(k.g * f), d: Math.floor(k.d * f) }; s.g -= o.g; s.d -= o.d;
  const m = 1 + .3 * (s.b.twierdza - 1), nag = ok ? { g: Math.round(70 * m * (1 - r.pr / 100)), d: Math.round(55 * m * (1 - r.pr / 100)), xp: Math.round(25 * m) } : null; if (nag) { s.g += nag.g; s.d += nag.d; dodajXp(s, nag.xp); s.stat.ob = (s.stat.ob || 0) + 1; dzien(s, 'obrona', 1, t); }
  s.napW = { ok, ...o, kto: n.kto, pr: r.pr, gw: r.gw, nag, sam: 1 }; s.napOst = { uk: n.uk, th: n.th, ziarno: n.ziarno, ar: n.ar, kto: n.kto, pr: r.pr, gw: r.gw, t }; nastepny(s, t); return s.napW; }
const wabikZa = (s, t = Date.now()) => Math.max(0, (s.napO || 0) + NAPAD.wabik[s.b.straznica] * 60000 - t);
function zwab(s, t = Date.now()) { if (!s.b.straznica || s.nap || wabikZa(s, t)) return false; nowyNapad(s, t); return true; }
function obrona(s, op = {}) { return Walka(s, s.nap.wr, { ...op, mis: s.nap.wr.length > 1 ? 'fale' : '', obr: s.nap.n }); }
function poObronie(s, win, t = Date.now()) {
  const n = s.nap.n, kto = s.nap.kto; if (!win) { const o = kradna(s); s.g -= o.g; s.d -= o.d; nastepny(s, t); return { ...o, kto }; }
  const m = (1 + .45 * (n - 1)) * (1 + .08 * s.b.straznica), r = () => .9 + Math.random() * .2, o = { g: Math.round(95 * m * r()), d: Math.round(80 * m * r()), p: 2 + n, xp: Math.round(45 * m * (1 + .1 * s.b.plac)), kto };
  s.g += o.g; s.d += o.d; s.p += o.p; s.stat.w++; s.stat.ob = (s.stat.ob || 0) + 1; dzien(s, 'obrona', 1, t); o.lvl = dodajXp(s, o.xp); s.kart = oferta(s); nastepny(s, t); return o; }

/* wyprawa: wszystkie zdarzenia losuja sie przy wyjsciu z portu, a lup rosnie z czasem */
const TRASY = {
  patrol: { n: 'Patrol przybrzeżny', o: 'Blisko domu. Prawie nic nie grozi.', h: .5, m: 1, pe: .4, co: 30, sz: .3, dm: 8 },
  szlak: { n: 'Szlak kupiecki', o: 'Pełne ładownie, ale i piraci.', h: 2, m: 1, pe: .9, co: 30, sz: .5, dm: 13 },
  noc: { n: 'Nocny rajd', o: 'Wyślij ich przed snem, rano odbierzesz skarby.', h: 8, m: .7, pe: .75, co: 60, sz: .55, dm: 17 }
};
const CZESCI = { lad: { n: 'Ładownia', o: 'Mieści więcej łupu' }, kad: { n: 'Kadłub', o: 'Więcej życia statku' }, zag: { n: 'Żagle', o: 'Szybciej zbiera łupy' } };
const kosztCz = (s, c) => { const l = s.st[c]; return l < MAXB ? [[60, 80, 0], [150, 180, 0], [400, 480, 0], [1200, 1400, 0], [3200, 3600, 0], [7500, 8000, 0], [16000, 17000, 0]][l] : null; };
const statek = s => ({ hp: 70 + 30 * s.st.kad + 10 * s.b.stocznia, lad: 150 + 60 * s.b.stocznia + 90 * s.st.lad, zal: s.b.stocznia ? 2 + s.b.stocznia : 0, tem: 1 + .15 * s.st.zag });
const hpSt = (s, t = Date.now()) => Math.min(statek(s).hp, Math.floor(s.st.hp + (s.wyp ? 0 : Math.max(0, t - s.st.t) / GODZ * 12)));
function ulepszSt(s, c) { const k = kosztCz(s, c); if (!k || s.wyp || s.st[c] >= s.b.stocznia || !stac(s, k)) return false; plac(s, k); s.st.hp = hpSt(s); s.st.t = Date.now(); s.st[c]++; if (c === 'kad') s.st.hp += 30; return true; }
const prowiant = (tr, z) => Math.ceil(z * 2.5 * TRASY[tr].h);
const tempo = (s, tr, z) => (45 + 20 * z) * TRASY[tr].m * statek(s).tem;
const obrz = (s, tr) => TRASY[tr].dm * (1 - .1 * s.b.latarnia);
const ryzyko = (s, tr, z) => { const T = TRASY[tr], e = T.h * 60 / T.co * T.sz * obrz(s, tr) * (1 - .04 * z) / hpSt(s); return e < .35 ? 0 : e < .75 ? 1 : 2; };
function wyprawaNie(s, tr, z) { if (!s.b.stocznia) return 'Najpierw Stocznia'; if (s.wyp) return 'Statek jest już na morzu'; if (z < 1 || wolniM(s) < z) return 'Za mało wolnych mieszkańców'; const p = prowiant(tr, z); if (s.jed < p || s.wod < p) return 'Za mało jedzenia lub wody'; if (hpSt(s) < statek(s).hp * .3) return 'Statek wymaga naprawy'; return ''; }
function wyprawa(s, tr, z, teraz = Date.now()) {
  if (wyprawaNie(s, tr, z)) return false; tik(s, teraz); const T = TRASY[tr], p = prowiant(tr, z), n = T.h * 60 / T.co, zd = []; s.jed -= p; s.wod -= p; let hp = hpSt(s, teraz), koniec = T.h * GODZ, rozb = 0;
  for (let i = 1; i <= n; i++) { const t = Math.round((i - .5 + (Math.random() - .5) * .6) * T.co * 60000), r = Math.random(); if (r < T.sz) { const v = Math.max(1, Math.round(obrz(s, tr) * (.6 + Math.random() * .8) * (1 - .04 * z))); hp -= v; zd.push([t, los(['burza', 'piraci', 'rekin', 'skaly']), v]); if (hp <= 0) { koniec = t; rozb = 1; break; } } else if (r > .78) zd.push([t, los(['wrak', 'kupiec']), 20 + Math.random() * 25 | 0]); }
  s.wyp = { tr, z, od: teraz, do: teraz + koniec, kon: teraz + koniec, zd, rozb, hp0: hpSt(s, teraz), tem: tempo(s, tr, z), lad: statek(s).lad, pe: T.pe * (.6 + .1 * z), gd: .4 + Math.random() * .2 }; return true;
}
function stanW(s, teraz = Date.now()) { // co statek wiezie w tej chwili
  const w = s.wyp, t = Math.min(teraz, w.kon) - w.od, zd = w.zd.filter(z => z[0] <= t), dod = zd.filter(z => ['wrak', 'kupiec'].includes(z[1])).reduce((a, z) => a + z[2], 0), hp = Math.max(0, w.hp0 - zd.filter(z => !['wrak', 'kupiec'].includes(z[1])).reduce((a, z) => a + z[2], 0));
  const roz = w.rozb && teraz >= w.kon, ile = Math.min(w.lad, t / GODZ * w.tem + dod) * (roz ? .5 : 1);
  return { ile: Math.floor(ile), lad: w.lad, g: Math.floor(ile * w.gd), d: Math.floor(ile * (1 - w.gd)), p: Math.floor(t / GODZ * w.pe * (roz ? .5 : 1)), hp, zd, roz, wraca: !!w.wr, gotowe: teraz >= w.do, zost: Math.max(0, w.do - teraz) };
}
function zawroc(s, teraz = Date.now()) { const w = s.wyp; if (!w || w.wr || teraz >= w.kon) return false; w.wr = 1; w.rozb = 0; w.kon = teraz; w.do = teraz + Math.min(30 * 60000, (teraz - w.od) * .2); return true; }
function odbierzW(s, teraz = Date.now()) { if (!s.wyp || teraz < s.wyp.do) return null; tik(s, teraz); const o = stanW(s, teraz); s.g += o.g; s.d += o.d; s.p += o.p; s.st.hp = o.hp; s.st.t = s.wyp.do; s.wyp = null; s.stat.wy = (s.stat.wy || 0) + 1; return o; }
const kosztNap = s => Math.ceil((statek(s).hp - hpSt(s)) * .6);
function napraw(s) { const k = kosztNap(s); if (s.wyp || !k || s.d < k) return false; s.d -= k; s.st.hp = statek(s).hp; s.st.t = Date.now(); return true; }

const STARE_CELE = ['tartak', 'w1', 'kuznia', 'ul', 'pkt', 'tawerna', 'bk', 'tw2', 'bw', 'tw3', 'bwi'];
const ktoryCel = s => CELE.find(c => !s.cele.includes(c.id));
function nagrodaC(s) { const c = ktoryCel(s); if (!c || !c.t(s)) return null; s.cele.push(c.id); s.g += c.n[0]; s.d += c.n[1]; s.p += c.n[2]; return c; }
function migruj(s, teraz = Date.now()) { // stary zapis dostaje nowa wyspe i zachowuje wszystko, co mial
  if (!s.wer3) { s.wer3 = 1; if (!s.wet && (s.im || s.xp > 0 || s.lvl > 1 || s.stat && s.stat.w > 0)) s.wet = 1; } // gral przed wersja 3D: czeka na niego Kufer weterana
  const p = { g: 0, d: 0, p: 0, lvl: 1, xp: 0, pkt: 0, sila: 0, garda: 0, serce: 0, max: 1, tal: [], noszone: [], karty: [], b: {}, zb: {}, stat: {} }; for (const k in p) if (s[k] == null || Number.isNaN(s[k])) s[k] = p[k]; // brak podstaw (uciety zapis) nie moze wywrocic gry
  s.b.twierdza = s.b.twierdza || 1; for (const b of ['tartak', 'skarbiec']) if (s.zb[b] == null) s.zb[b] = teraz; for (const q of ['w', 'b', 'u']) s.stat[q] = s.stat[q] || 0; if (s.nid == null) s.nid = 1 + s.karty.reduce((a, c) => Math.max(a, c.id), 0);
  for (const b in BUDYNKI) if (s.b[b] === undefined) s.b[b] = 0; if (s.zb.rybacy === undefined) s.zb.rybacy = teraz; if (s.zb.danina === undefined) s.zb.danina = teraz; if (s.cies) { s.b.chata2 = Math.max(s.b.chata2, +(s.cies > 1)); s.b.chata3 = Math.max(s.b.chata3, +(s.cies > 2)); delete s.cies; }
  if (s.szk) { s.kol = { koszary: { l: s.szk, t: s.szkT || teraz } }; delete s.szk; delete s.szkT; }
  const d = { sk: [], woj: {}, kol: {}, poz: {}, ob: [], oid: 1, sty: {}, wul: {}, arch: {}, dzika: 1, nap: null, napT: 0, bud: [], jed: 40, wod: 40, lud: 0, lp: 0, pod: 0, syt: 1, tik: teraz, pr: {}, st: { lad: 0, kad: 0, zag: 0, hp: 999, t: teraz }, wyp: null, talie: [{ n: 'Pierwsza talia', id: [], w: 0, l: 0 }], ta: 0, bur: 0, skrz: 1, sl: { l: 0, x: 0 }, zlec: [], mi: {}, rek: 0, cele: STARE_CELE.slice(0, s.cel || 0) }; for (const k in d) if (s[k] == null) s[k] = d[k];
  if (s.pole) { for (const b in s.pole) if (!s.poz[b]) ustawNa(s, b, s.pole[b]); delete s.pole; }
  for (const b of ['twierdza', 'ciesle', ...Object.keys(BUDYNKI)]) if (b === 'ciesle' || s.b[b] || wBud(s, b)) ustawNa(s, b);
  for (const b in s.sty) if (!STYLE[s.sty[b]]) delete s.sty[b]; if (!STYLE[s.ost]) delete s.ost;
  s.karty = s.karty.filter(c => KARTY[c.k]); s.noszone = (s.noszone || []).filter(k => TALIZMANY[k]); s.tal = (s.tal || []).filter(k => TALIZMANY[k]); s.zlec = s.zlec.filter(z => ZLECENIA[z.k]); noweZlec(s); if (s.rejs) { s.rejs.pam = s.rejs.pam || []; s.rejs.kla = s.rejs.kla || []; s.rejs.wody = s.rejs.wody || s.rejs.n; }
  const ilu = {}; for (const c of s.karty) if (c.t && dozw(s, c.k) && (ilu[c.k] = (ilu[c.k] || 0) + 1) > limit(c.k)) c.t = 0; uzupelnij(s); zapiszT(s); return s; }

const pula = s => Object.keys(KARTY).filter(k => { const z = KARTY[k].z; return z && (z[0] === 'kl' ? s.kl === z[1] && s.lvl >= z[2] : s.b[z[0]] >= z[1]); });
const klasowa = k => { const z = KARTY[k].z; return !!z && (z[0] === 'kl' || z[0] === 'tr' && !!z[1]); };
const dozw = (s, k) => !klasowa(k) || KARTY[k].z[1] === s.kl; // karte klasowa zagra tylko ta klasa
const wTalii = s => s.karty.filter(c => c.t && dozw(s, c.k));
function wybierzKlase(s, k) { // karty innych klas ida do skrzyni, wlasne wracaja do talii
  s.kl = k; s.klz = s.klz || []; const nowa = !s.klz.includes(k); for (const c of s.karty) if (c.t && !dozw(s, c.k)) c.t = 0;
  if (nowa) { s.klz.push(k); const m = {}; for (const q of KLASY[k].st) { m[q] = (m[q] || 0) + 1; if (s.karty.filter(c => c.k === q).length < m[q]) dodajKarte(s, q); } }
  else for (const c of s.karty) if (!c.t && klasowa(c.k) && !czemuT(s, c)) c.t = 1;
  uzupelnij(s); zapiszT(s); return nowa; }
function stworz(s, o) { // kreator postaci
  s.pl = o.pl === 'B' ? 'B' : 'A'; s.im = String(o.im || '').trim().slice(0, 16) || (s.pl === 'B' ? 'Ruda Berta' : 'Rudy Bartosz'); const nowy = !s.po; if (nowy) s.klz = (s.klz || []).filter(k => k !== o.kl); const n = (nowy || s.kl !== o.kl) && wybierzKlase(s, o.kl); // stary zapis dobiera brakujace karty startowe
 
  if (!s.po && POCH[o.po]) { s.po = o.po; const f = POCH[o.po].f; for (const q in f) s[q] += f[q]; } return n; }
const ilePosiada = (s, k) => s.karty.filter(c => c.k === k).length;
function oferta(s, tylkoKl) { // rzadkie karty wypadaja rzadziej, a chetniej te, ktore pasuja do rodow z Twojej talii i ktorych nie masz; zawsze jest karta klasowa
  const t = zestawy(s), moje = Object.keys(t).sort((a, b) => t[b] - t[a]).slice(0, 2), waga = k => Math.random() ** (1 / (RZAD[KARTY[k].q].w / 30 * .6 ** Math.min(4, ilePosiada(s, k)) * (KARTY[k].dla && KARTY[k].dla[0] === s.kl ? 1.7 : 1) * (moje.includes(KARTY[k].r) ? 1.6 : 1) * (wodyR(s) && WODY_E[wodyR(s)].rody.includes(KARTY[k].r) ? 1.8 : 1))), p = pula(s).map(k => [waga(k), k]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  if (tylkoKl) { const q = p.filter(klasowa); if (q.length) return q.slice(0, 3); } const kl = p.find(klasowa), o = p.slice(0, 3); if (kl && !o.some(klasowa)) o[Math.random() * 3 | 0] = kl; return o; }
const trofea = s => tasuj(Object.keys(KARTY).filter(k => KARTY[k].z && KARTY[k].z[0] === 'tr' && dozw(s, k) && !ilePosiada(s, k))).sort((a, b) => klasowa(b) - klasowa(a)).slice(0, 3);
function dodajKarte(s, k, skrzynia) { const c = { id: s.nid++, k, u: KARTY[k].z ? 0 : 1, t: 0 }; s.karty.push(c); if (!skrzynia && !czemuT(s, c)) c.t = 1; return c; }
/* ulepszanie do poziomu Kuzni; od drugiego trzeba tez bursztynu */
const kosztUl = (c, s) => { const u = c.u || 0, r = s ? [0, 0, 10, 10, 20, 20, 30, 30][s.b.kuznia] : 0; return u ? [[0, 100, 220, 480, 1000, 2000, 4000][u] - r, 0, 0, [0, 20, 40, 70, 110, 160, 220][u]] : [40 + (KARTY[c.k].z ? 20 : 0) - r, 0, 0, 0]; };
/* karte danego rodu ulepszysz najwyzej do poziomu jego budynku; Kuznia musi stac */
const RODB = { proch: 'bateria', ostrze: 'kuznia', zelazo: 'straznica', morze: 'latarnia', rum: 'tawerna', zaloga: 'koszary', klatwa: 'wrozka', skarb: 'skarbiec' };
const budK = k => RODB[KARTY[k].r] || 'kuznia';
const ulepszNie = (s, c) => { const u = c.u || 0, b = budK(c.k); return s.b.kuznia < 1 ? 'Najpierw zbuduj Kuźnię' : u >= MAXB ? 'Najwyższy poziom' : u >= s.b[b] ? `Wymaga: ${BUDYNKI[b].n}, poziom ${u + 1}` : ''; };
function ulepsz(s, id) { const c = s.karty.find(x => x.id === id); if (!c || ulepszNie(s, c) || !stac(s, kosztUl(c, s))) return false; plac(s, kosztUl(c, s)); c.u = (c.u || 0) + 1; s.stat.u++; dzien(s, 'ulepsz'); return true; }
function losujTal(s) { const m = Object.keys(TALIZMANY).filter(t => !s.tal.includes(t)); if (!m.length) return null; const t = los(m); s.tal.push(t); if (s.noszone.length < 3) s.noszone.push(t); return t; }

/* ---------- talie, bursztyn, skrzynie ---------- */
const bazowa = k => !KARTY[k].z; // Ciecie i Kotwica: bez limitu kopii
const limit = k => bazowa(k) ? 99 : RZAD[KARTY[k].q].l;
const zestawy = (s, l = wTalii(s)) => { const t = {}; for (const c of l) { const r = KARTY[c.k].r; t[r] = (t[r] || 0) + 1; } return t; };
/* dlaczego karty nie mozna teraz wlozyc do talii; '' gdy mozna */
function czemuT(s, c) { if (!dozw(s, c.k)) return `Zagra ją tylko ${KLASY[KARTY[c.k].z[1]].n}`; const t = wTalii(s); if (t.length >= TALIA_MAX) return `Talia mieści ${TALIA_MAX} kart`; const n = t.filter(x => x.k === c.k).length; return n >= limit(c.k) ? `Najwyżej ${ile(limit(c.k), 'kopia', 'kopie', 'kopii')} w talii` : ''; }
function doTalii(s, id) { const c = s.karty.find(x => x.id === id); if (!c || c.t || czemuT(s, c)) return false; c.t = 1; return true; }
function zTalii(s, id) { const c = s.karty.find(x => x.id === id); if (!c || !c.t || wTalii(s).length <= TALIA_MIN) return false; c.t = 0; return true; }
const wartK = c => { const K = KARTY[c.k]; return (bazowa(c.k) ? 0 : 2) + K.q * 1.2 + (c.u || 0) * 1.3 + (K.dla ? .4 : 0); };
const uzupelnij = s => { for (const c of s.karty.filter(c => !c.t).sort((a, b) => wartK(b) - wartK(a))) if (wTalii(s).length < TALIA_MIN && !czemuT(s, c)) c.t = 1; };
/* zapisane talie: kazda to lista id kart; wybrana zyje w polach t */
const zapiszT = s => { s.talie[s.ta].id = s.karty.filter(c => c.t).map(c => c.id); };
function wezT(s, i) { if (!s.talie[i]) return false; zapiszT(s); s.ta = i; const id = new Set(s.talie[i].id); for (const c of s.karty) c.t = 0; for (const c of s.karty) if (id.has(c.id) && !czemuT(s, c)) c.t = 1; uzupelnij(s); zapiszT(s); return true; }
function nowaT(s, n) { if (s.talie.length >= 6) return false; zapiszT(s); s.talie.push({ n: n || `Talia ${s.talie.length + 1}`, id: s.talie[s.ta].id.slice(), w: 0, l: 0 }); s.ta = s.talie.length - 1; return true; }
function usunT(s, i) { if (s.talie.length < 2) return false; if (s.ta === i) wezT(s, i ? i - 1 : 1); s.talie.splice(i, 1); if (s.ta > i) s.ta--; return true; }
/* podpowiedz: dwa rody, w ktorych masz najwiecej dobrego, i krzywa kosztow */
function ulozT(s, rody, ileK = 16) {
  const moje = s.karty.filter(c => dozw(s, c.k)), war = {}; for (const c of moje) if (!bazowa(c.k)) war[KARTY[c.k].r] = (war[KARTY[c.k].r] || 0) + wartK(c); for (const r of pasat()) if (war[r]) war[r] *= 1.15;
  for (const q of KAPRODY) if (q.kl === s.kl && war[q.r]) war[q.r] *= 1.15; const lider = Object.keys(war).sort((a, b) => war[b] - war[a])[0]; for (const d2 of DUETY) if (d2.r.includes(lider)) { const r = d2.r.find(x => x !== lider); if (war[r]) war[r] *= 1.2; } // drugi rod chetniej taki, ktory tworzy duet
  const top = rody && rody.length ? rody : Object.keys(war).sort((a, b) => war[b] - war[a]).slice(0, 2), drogie = k => KARTY[k].k === 'X' || KARTY[k].k > 4; for (const c of s.karty) c.t = 0; let d = 0;
  for (const c of moje.map(c => [wartK(c) + (top.includes(KARTY[c.k].r) ? 2.5 : 0) - (KARTY[c.k].k > 2 ? .3 * (KARTY[c.k].k - 2) : 0), c]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { if (wTalii(s).length >= ileK) break; if (drogie(c.k) && d >= ileK / 5) continue; if (!czemuT(s, c)) { c.t = 1; if (drogie(c.k)) d++; } }
  uzupelnij(s); zapiszT(s); return top; }
const rozb = c => Math.round(RZAD[KARTY[c.k].q].rozb * (1 + .6 * (c.u || 0)));
function rozbij(s, id) { const c = s.karty.find(x => x.id === id); if (!c || c.t || bazowa(c.k)) return 0; const v = rozb(c); s.karty = s.karty.filter(x => x !== c); for (const t of s.talie) t.id = t.id.filter(x => x !== id); s.bur += v; return v; }
/* kopie ponad limit, ktore do niczego sie nie przydadza */
const nadmiar = s => { const n = {}; return s.karty.slice().sort((a, b) => (b.t - a.t) || (b.u || 0) - (a.u || 0)).filter(c => { n[c.k] = (n[c.k] || 0) + 1; return !bazowa(c.k) && !c.t && !c.u && n[c.k] > limit(c.k); }); };
const wykujNie = (s, k) => { const z = KARTY[k].z; return !z || z[0] === 'tok' ? 'Tej karty nie da się wykuć' : z[0] === 'wo' ? `Tylko z łupów: ${WODY[z[1]]}${z[2] ? `, od poziomu ${z[2]}` : ''}` : !dozw(s, k) ? 'Karta innej klasy' : z[0] === 'tr' ? s.max < 4 ? 'Najpierw pokonaj władcę Wód Widma' : '' : !pula(s).includes(k) ? z[0] === 'kl' ? `Od ${z[2]}. poziomu kapitana` : `Wymaga: ${BUDYNKI[z[0]].n}, poziom ${z[1]}` : ''; };
function wykuj(s, k) { const v = RZAD[KARTY[k].q].two; if (wykujNie(s, k) || s.bur < v) return null; s.bur -= v; return dodajKarte(s, k, 1); }
const losQ = (l, min = 0) => { const p = l.filter(k => KARTY[k].q >= min), q = p.length ? p : l; let x = Math.random() * q.reduce((a, k) => a + RZAD[KARTY[k].q].w, 0); for (const k of q) { x -= RZAD[KARTY[k].q].w; if (x <= 0) return k; } return q[0]; };
const wSkrzyni = s => pula(s).concat(Object.keys(KARTY).filter(k => KARTY[k].z && KARTY[k].z[0] === 'tr' && dozw(s, k) && s.max > 2));
function otworz(s, typ) { const S = SKRZYNIE[typ], p = wSkrzyni(s); if (!p.length) return null; if (typ === 'zwykla' && s.skrz > 0) s.skrz--; else { if (!stac(s, S.koszt)) return null; plac(s, S.koszt); } return Array.from({ length: S.ile }, (x, i) => dodajKarte(s, losQ(p, i ? 0 : S.gw), 1)); }
/* ---------- cele dnia: trzy na dobe, male nagrody, za komplet zwykla skrzynka ---------- */
const CELE_D = {
  walka: { n: 'Wygraj walki kartami', ile: 3, ok: () => true },
  rejs: { n: 'Wróć cało z rejsu', ile: 1, ok: () => true },
  buduj: { n: 'Zacznij budowę albo rozbudowę', ile: 2, ok: () => true },
  zbierz: { n: 'Zbierz urobek z Tartaku lub Skarbca', ile: 4, ok: s => s.b.tartak || s.b.skarbiec },
  szkol: { n: 'Wyszkol żołnierzy', ile: 6, ok: s => s.b.koszary },
  podboj: { n: 'Wygraj bitwę na archipelagu', ile: 1, ok: s => s.b.koszary },
  obrona: { n: 'Odeprzyj napad piratów', ile: 1, ok: s => s.b.twierdza >= 2 && s.stat.w >= 4 },
  skrzynia: { n: 'Otwórz skrzynię z rejsu', ile: 1, ok: s => s.sk && s.sk.length },
  ulepsz: { n: 'Ulepsz kartę w Kuźni', ile: 1, ok: s => s.b.kuznia } };
const dzienK = t => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const nagD = (s, i) => { const m = Math.max(1, s.b.twierdza); return i === 2 ? { p: 2 } : i ? { d: 30 + 25 * m } : { g: 40 + 30 * m }; };
function celeD(s, t = Date.now()) { const k = dzienK(t); if (s.dz && s.dz.d === k) return s.dz;
  const l = tasuj(Object.keys(CELE_D).filter(q => CELE_D[q].ok(s))), wyb = ['walka', ...l.filter(q => q !== 'walka')].slice(0, 3); s.dz = { d: k, l: tasuj(wyb).map(q => ({ k: q, j: 0, n: CELE_D[q].ile, o: 0 })), bon: 0 }; return s.dz; }
function dzien(s, k, v = 1, t = Date.now()) { if (!s.b) return; const z = celeD(s, t); for (const c of z.l) if (c.k === k && !c.o) c.j = Math.min(c.n, c.j + v); }
function odbierzD(s, i, t = Date.now()) { const z = celeD(s, t), c = z.l[i]; if (!c || c.o || c.j < c.n) return null; c.o = 1; const n = nagD(s, i); s.g += n.g || 0; s.d += n.d || 0; s.p += n.p || 0;
  if (!z.bon && z.l.every(q => q.o)) { z.bon = 1; n.sk = dajS(s, 0, t); } return n; }

/* ---------- skrzynie z rejsow: jedna za kazdy udany rejs, otwiera sie jedna naraz ---------- */
const SKRZ = [{ n: 'Skrzynka zwykła', h: 3, ile: 3, gw: 0, g: 60 }, { n: 'Skrzynia rzadka', h: 8, ile: 4, gw: 1, g: 150 }, { n: 'Skrzynia epicka', h: 12, ile: 5, gw: 2, g: 350 }, { n: 'Skrzynia legendarna', h: 24, ile: 6, gw: 3, g: 800 }], SLOTY = 4;
/* rzadkosc: im dalej i na trudniejszych wodach, tym lepsza */
function rzadS(r, los = Math.random()) { if (r.widmoW) return Math.min(3, 1 + rzadS({ ...r, widmoW: 0 }, los)); const n = (r.bez ? 1 + Math.min(6, r.bez) / 2 : r.wody || 1) + (r.zn === 'sztorm' ? .8 : 0), b = r.byl.length >= 8 ? 1 : 0, L = .004 + .008 * n + .025 * b, E = L + .03 + .035 * n + .05 * b, R = E + .22 + .05 * n; return los < L ? 3 : los < E ? 2 : los < R ? 1 : 0; }
const czasS = q => SKRZ[q].h * 3600000;
const otwieraS = s => s.sk.find(x => x.do);
function dajS(s, q, t = Date.now()) { if (s.sk.length >= SLOTY) { const g = SKRZ[q].g; s.g += g; return { q, g }; } const x = { q, od: t }; s.sk.push(x); return x; }
function otworzS(s, i, t = Date.now()) { const x = s.sk[i]; if (!x || x.do || otwieraS(s)) return false; x.do = t + czasS(x.q); return true; }
const gotowaS = (x, t = Date.now()) => x && x.do && x.do <= t;
function przyspieszS(s, i, t = Date.now()) { const x = s.sk[i]; if (!x) return false; const z = x.do ? Math.max(0, x.do - t) : czasS(x.q); if (otwieraS(s) && !x.do) return false; const p = perlyZa(z); if (s.p < p) return false; s.p -= p; x.do = t; return true; }
function odbierzS(s, i, t = Date.now()) { const x = s.sk[i]; if (!gotowaS(x, t)) return null; const S = SKRZ[x.q], p = wSkrzyni(s); s.sk.splice(i, 1); s.g += S.g; s.stat.sk = (s.stat.sk || 0) + 1; dzien(s, 'skrzynia', 1, t);
  return { q: x.q, g: S.g, l: p.length ? Array.from({ length: S.ile }, (y, j) => dodajKarte(s, losQ(p, j ? j === 1 && x.q > 1 ? x.q - 1 : 0 : x.q), 1)) : [] }; }
/* Kufer weterana: raz na konto dla tych, ktorzy grali przed wersja 3D (s.wet: 1 czeka, 2 odebrany); surowce na mniej wiecej dwie nastepne rozbudowy */
function coKufer(s) { const t = Math.max(1, Math.min(MAXB, s.b.twierdza)), a = BUDYNKI.kuznia.koszt[t], b = BUDYNKI.skarbiec.koszt[t], boss = s.max > 1; return { g: Math.max(150, a[0] + b[0]), d: Math.max(150, a[1] + b[1]), p: s.lvl >= 5 ? 15 : 0, wyb: s.lvl >= 5, boss, skrz: boss ? [1, 2] : [1] }; }
function odbierzK(s) {
  if (s.wet !== 1) return null; const o = coKufer(s), p = wSkrzyni(s), l = []; s.wet = 2; s.tyt = 'wilk'; s.g += o.g; s.d += o.d; s.p += o.p;
  if (p.length) for (const q of o.skrz) for (let j = 0; j < SKRZ[q].ile; j++) l.push(dodajKarte(s, losQ(p, j ? 0 : q), 1));
  if (o.boss) { const t = zestawy(s), r = pula(s).filter(k => KARTY[k].w && KARTY[k].w.ro).sort((a, b) => (t[KARTY[b].r] || 0) - (t[KARTY[a].r] || 0)); if (r.length) l.push(dodajKarte(s, r[0], 1)); }
  if (o.wyb && !s.kart) { const k = oferta(s, true); if (k.length) s.kart = k; }
  return { q: o.boss ? 2 : 1, g: o.g, l }; }
/* karty zdobyte po drodze sa tylko na ten rejs: slabsze, nie wracaja do talii */
function ofertaR(s) { const p = oferta(s).map(k => KARTY[k].q > 1 ? losQ(pula(s).filter(q => KARTY[q].q <= 1)) || k : k); return [...new Set(p)]; }
function wezR(s, k) { const r = s.rejs; if (!r || !k) return null; r.tk = r.tk || []; const c = { id: 1e6 + r.tk.length + 1, k, u: 1, rejs: 1 }; r.tk.push(c); return c; }
const taliaR = s => wTalii(s).concat(s.rejs && s.rejs.tk || []);

/* ---------- rozwoj bez konca ---------- */
const TYDZ = 7 * 24 * 3600000, pasat = (t = Date.now()) => { const l = Object.keys(RODY), w = Math.floor(t / TYDZ), a = w % 8, b = (w * 3 + 2) % 8; return [l[a], l[a === b ? (b + 1) % 8 : b]]; }, pasatDo = (t = Date.now()) => TYDZ - t % TYDZ;
const mistrz = (s, k = s.kl) => { let x = s.mi && s.mi[k] || 0, l = 0; while (x >= 30 + 12 * l) { x -= 30 + 12 * l; l++; } return { l, x, do: 30 + 12 * l }; };
function slawa(s, x) {
  const n = []; s.sl.x += x; while (s.sl.x >= slawaDo(s.sl.l)) { s.sl.x -= slawaDo(s.sl.l); const q = { ...SLAWA[s.sl.l % SLAWA.length] }; s.sl.l++; if (q.tal) { q.t = losujTal(s); if (!q.t) { delete q.tal; q.bur = 60; } } s.g += q.g || 0; s.d += q.d || 0; s.p += q.p || 0; s.bur += q.bur || 0; s.skrz += q.skrz || 0; q.l = s.sl.l; n.push(q); } return n; }
function noweZlec(s) { while (s.zlec.length < 3) { const k = los(Object.keys(ZLECENIA).filter(k => !s.zlec.some(z => z.k === k))), Z = ZLECENIA[k], z = { k, j: 0, n: Z.ile }; if (Z.rod) z.r = los(Object.keys(RODY)); s.zlec.push(z); } }
const mozeZmienic = s => s.zlD !== Math.floor(Date.now() / 86400000);
function zmienZlec(s, i) { if (!mozeZmienic(s) || !s.zlec[i]) return false; s.zlD = Math.floor(Date.now() / 86400000); s.zlec.splice(i, 1); noweZlec(s); return true; }
/* po kazdej walce: zlecenia, mistrzostwo klasy, slawa i bilans talii */
function rozlicz(s, w, win) {
  const l = w.licznik, o = { zlec: [], sl: 0 }, n = s.rejs ? s.rejs.n : 1; for (const z of s.zlec) { const Z = ZLECENIA[z.k]; if (Z.win && !win) continue; z.j = Math.min(z.n, z.j + Z.l(l, z.r)); if (z.j >= z.n) o.zlec.push(z); }
  if (o.zlec.length) { s.zlec = s.zlec.filter(z => !o.zlec.includes(z)); s.bur += ZLEC_NAG.bur * o.zlec.length; o.sl += ZLEC_NAG.sl * o.zlec.length; noweZlec(s); }
  if (win) dzien(s, 'walka'); const t = s.talie[s.ta]; t[win ? 'w' : 'l'] = (t[win ? 'w' : 'l'] || 0) + 1; o.sl += Math.round((win ? 9 : 3) * (1 + .35 * (n - 1))); o.nag = slawa(s, o.sl);
  const a = mistrz(s).l; if (s.kl) s.mi[s.kl] = (s.mi[s.kl] || 0) + Math.round((win ? 8 : 3) * (1 + .2 * (n - 1))); o.mi = mistrz(s).l > a ? mistrz(s).l : 0; return o; }
/* ---------- Bezkres: rejs bez konca. Kazda glebina to nowa mapa, wladca, pamiatka do wyboru i jedna klatwa morza wiecej ---------- */
const nGl = g => 1 + .28 * (g - 1), startGl = s => Math.max(1, (s.rek || 0) - 2);
const pamDo = s => tasuj(Object.keys(PAMIATKI).filter(k => !s.rejs.pam.includes(k))).slice(0, 3);
const wezPam = (s, k) => { if (!PAMIATKI[k] || !s.rejs) return false; const a = maxHp(s); s.rejs.pam.push(k); s.rejs.hp += Math.max(0, maxHp(s) - a); return true; };
const dorzucK = s => { const k = los(Object.keys(KLATWY).filter(k => !s.rejs.kla.includes(k))); if (k) s.rejs.kla.push(k); s.rejs.hp = Math.min(s.rejs.hp, maxHp(s)); return k; };
/* start blisko rekordu: pominiete glebiny oddaja swoje pamiatki i klatwy */
function bezkres(s) { wyplyn(s, 1, startGl(s)); for (let g = 1; g < s.rejs.bez; g++) { const k = pamDo(s)[0]; if (k) wezPam(s, k); dorzucK(s); } s.rejs.hp = maxHp(s); }
function glebiej(s) { const r = s.rejs; s.rek = Math.max(s.rek || 0, r.bez); wyplyn(s, 1, r.bez + 1); Object.assign(s.rejs, { pam: r.pam, kla: r.kla, lup: r.lup, hp: r.hp }); const k = dorzucK(s); s.rejs.hp = Math.min(maxHp(s), s.rejs.hp + Math.round(maxHp(s) * .4)); return k; }

const kartyW = n => Object.keys(KARTY).filter(k => KARTY[k].z && KARTY[k].z[0] === 'wo' && KARTY[k].z[1] === n);
/* lup wod: najpierw karty, ktorych jeszcze nie masz, potem kolejne kopie; mocniejsze odblokowuje poziom wod */
function lupW(s) { const n = wodyR(s); if (!n) return []; const l = kartyW(n).filter(k => KARTY[k].z[2] <= lvW(s, n)); return [...tasuj(l.filter(k => !ilePosiada(s, k))), ...tasuj(l.filter(k => ilePosiada(s, k)))].slice(0, 3); }
const nowaKW = (n, lv) => kartyW(n).filter(k => KARTY[k].z[2] === lv).map(k => KARTY[k].n);
function wladcaW(s) { const r = s.rejs; if (!r || r.bez) return 0; s.lvW = s.lvW || {}; s.lvW[r.wody] = (s.lvW[r.wody] || 0) + 1; return s.lvW[r.wody]; }
function dalejW(s) { const r = s.rejs; wyplyn(s, r.wody); Object.assign(s.rejs, { lup: r.lup, tk: r.tk, hp: r.hp, etap: (r.etap || 1) + 1, mapa: r.mapa }); s.rejs.hp = Math.min(maxHp(s), s.rejs.hp + Math.round(maxHp(s) * .35)); return s.rejs; }
/* ---------- rejs ---------- */
/* gl: glebina Bezkresu; wtedy n rosnie bez konca, a wladcy krążą po wszystkich wodach */
function wyplyn(s, n, gl) {
  const lv = gl ? 0 : lvW(s, n), nr = gl ? nGl(gl) : n + LV_K * lv; if (gl) n = 1 + (gl - 1) % 3;
  const wsz = r => tasuj(Object.keys(WROGOWIE).filter(k => WROGOWIE[k].r === r)), z = wsz('w'), lat = ['szczypek', 'meduza', 'rozdymka', 'malpa', 'pustelnik', 'pelikan', 'konik', 'kaktus'], boss = los(BOSSY[Math.min(n, 3)]), gr = tasuj(GRUPY.filter(g => n > 1 || g.length < 3 || s.stat.w > 5)), szansa = p => Math.random() < p;
  const p = !s.stat.w ? 'szczypek' : n === 1 ? los(lat) : z[0]; z.splice(z.indexOf(p), 1); z.unshift(p); const stary = s.stat.w > 2;
  const g4 = szansa(.5), typ = WEZLY.slice(), mis = {}, pog = {}; // jedna z wysp zawsze ma grupe, pierwsza walka czasem
  const wr = { 0: stary && szansa(.4) ? gr[0] : z[0], 1: g4 ? z[1] : gr[1], 4: g4 ? gr[1] : z[2], 5: wsz('e')[0], 7: boss };
  if (s.stat.w) { const t = Math.random(); if (t < .4) { typ[2] = 'walka'; wr[2] = 'szop'; mis[2] = 'zlodziej'; } else if (t < .65) typ[2] = 'kupiec'; if (szansa(.3)) typ[3] = 'zdarzenie'; if (typ[2] !== 'kupiec' && szansa(.5)) typ[6] = 'kupiec'; }
  if (stary) for (const i of tasuj([1, 4]).slice(0, szansa(.35) ? 2 : 1)) if (szansa(.75)) { const m = mis[i] = los(['przetrwaj', 'fale']), g = tasuj(GRUPY.filter(q => q.length === 2)); wr[i] = m === 'fale' ? [g[0], g[1], [z[3 + i % 2]]] : g[0]; }
  if (stary) for (const i of [0, 1, 4]) if (szansa(.28)) pog[i] = los(Object.keys(POGODA));
  if (n === 3 && !gl) for (const i of [0, 1, 2, 4, 5, 6]) if (!pog[i] && szansa(.5)) pog[i] = 'noc';
  const zn = stary && !gl && szansa(.5) ? los(Object.keys(ZNAKI)) : ''; if (zn === 'lawica') for (const i in typ) if (typ[i] === 'kupiec') typ[i] = +i === 2 ? 'skarb' : 'zdarzenie';
  if (s.stat.w > 4 && typ[6] === 'zdarzenie' && szansa(.14)) { typ[6] = 'widmo'; wr[6] = WIDMO; }
  zapiszT(s); s.rejs = { n: nr, wody: n, lv, etap: 1, bez: gl || 0, pam: [], kla: [], rzad: 0, byl: [], hp: 0, lup: { g: 0, d: 0, p: 0 }, wr, typ, mis, pog, kup: oferta(s), wym: s.b.wrozka, zd: Math.random() * ZDARZENIA.length | 0, zd2: Math.random() * ZDARZENIA.length | 0, zn, w: null }; if (s.bonR) { for (let i = 0; i < s.bonR; i++) wezR(s, ofertaR(s)[0]); s.rejs.mapa = s.bonR; s.bonR = 0; } s.rejs.hp = maxHp(s); // mapa skarbu z podboju
}
const typW = (r, i) => (r.typ || WEZLY)[i], nrZd = (r, i) => i === 3 ? r.zd2 === r.zd ? (r.zd + 1) % ZDARZENIA.length : r.zd2 : r.zd;
const fale = wr => Array.isArray(wr) ? Array.isArray(wr[0]) ? wr : [wr] : STRAZ[wr] ? [STRAZ[wr], [wr]] : [[wr]];
const mnoznik = (r, i) => (r.zn === 'mgla' ? 1.2 : r.zn === 'wiatr' ? .85 : 1) * (r.mis && MISJE[r.mis[i]] ? MISJE[r.mis[i]].lup : 1) * (r.pog && POGODA[r.pog[i]] ? POGODA[r.pog[i]].lup : 1);
/* skutki zdarzenia; zwraca, co sie stalo */
function zdarzenie(s, nr, j) {
  const r = s.rejs, w = { t: [], zle: 0 }, hp = v => { const a = r.hp; r.hp = Math.max(1, Math.min(maxHp(s), r.hp + v)); w.t.push(v > 0 ? `Odzyskujesz ${r.hp - a} życia.` : `Tracisz ${a - r.hp} życia.`); if (v < 0) w.zle = 1; };
  const rob = f => { if (f.los) return rob(los(f.los)); if (f.proba) { const [c, ile, tak, nie] = f.proba, u = s[c] >= ile; w.t.push(u ? 'Udało się!' : 'Nie tym razem.'); return rob(u ? tak : nie); }
    if (f.hp) hp(f.hp); if (f.g) { r.lup.g += f.g; w.t.push(f.g > 0 ? `Zyskujesz ${f.g} złota!` : `Płacisz ${-f.g} złota.`); } if (f.d) { r.lup.d += f.d; w.t.push(`Zyskujesz ${f.d} drewna.`); } if (f.p) { r.lup.p += f.p; w.t.push(`Zyskujesz ${f.p} perły.`); }
    if (f.xp) { w.t.push(`Zyskujesz ${f.xp} doświadczenia.`); if (dodajXp(s, f.xp)) w.t.push('Awans! Masz punkt rozwoju kapitana.'); } if (f.ul) { const c = los(wTalii(s).filter(c => !c.u)); if (c) { c.u = 1; w.ul = c.k; w.t.push(`Ulepszona karta: ${KARTY[c.k].n}.`); } else { r.lup.p += 2; w.t.push('Wszystko już ostre, więc dorzuca 2 perły.'); } }
    if (f.tal) { w.tal = losujTal(s); if (w.tal) w.t.push(`Talizman: ${TALIZMANY[w.tal].n}. ${DANE.opisM(TALIZMANY[w.tal].m)}.`); else { r.lup.p += 3; w.t.push('Masz już wszystkie talizmany, więc bierzesz 3 perły.'); } } if (f.karta) w.kart = oferta(s, f.karta === 2); };
  rob(ZDARZENIA[nr].w[j].f); return w; }
/* kupiec bierze najpierw zloto z ladowni, potem z portu */
const CENA_K = k => [20, 30, 45, 90][KARTY[k].q], CENA_H = 25, kasa = s => s.g + s.rejs.lup.g;
function zaplac(s, v) { if (kasa(s) < v) return false; const z = Math.min(v, s.rejs.lup.g); s.rejs.lup.g -= z; s.g -= v - z; return true; }
function kup(s, i) { const k = s.rejs.kup[i]; if (!k || !zaplac(s, CENA_K(k))) return null; s.rejs.kup[i] = null; return wezR(s, k); }
function leczKup(s) { if (s.rejs.lecz || !zaplac(s, CENA_H)) return false; s.rejs.lecz = 1; s.rejs.hp = Math.min(maxHp(s), s.rejs.hp + 20); return true; }
function lup(s, typ, mn = 1) {
  const m = (1 + .45 * (s.rejs.n - 1)) * mn, b = { walka: [34, 24, 1, 22], elita: [65, 45, 3, 45], widmo: [80, 55, 4, 60], boss: [120, 90, 5, 80], skarb: [45, 30, 1, 5] }[typ];
  const r = () => .88 + Math.random() * .24, o = { g: Math.round(b[0] * m * r() * (1 + (s.b.skarbiec > 2 ? .3 : 0) + (zasady(s).zlP || 0) / 100) * (wodyR(s) === 2 ? 1.25 : 1)), d: Math.round(b[1] * m * r()), p: b[2] + (s.rejs.n > 1 && typ !== 'skarb' ? Math.round(s.rejs.n - 1) : 0), xp: Math.round(b[3] * m * (1 + .1 * s.b.plac)) };
  if (typ === 'widmo') s.rejs.widmoW = 1; s.rejs.lup.g += o.g; s.rejs.lup.d += o.d; s.rejs.lup.p += o.p; o.lvl = dodajXp(s, o.xp); return o;
}
function dalej(s, w) { delete s.rejs.lecz; s.rejs.byl.push(w); s.rejs.rzad++; s.rejs.w = null; }
/* po rejsie kapitan dochodzi do siebie: kto zginal, odradza sie dlugo, kto wrocil poturbowany, tylko sie leczy. Tawerna skraca czas */
const MIN = 60000, czasKap = (s, sm, brak, n) => Math.round((sm ? 20 + 10 * n : brak * (24 + 6 * n)) * MIN * (1 - .06 * s.b.tawerna));
const czekaKap = (s, t = Date.now()) => s.kap ? Math.max(0, s.kap.do - t) : 0;
function leczKap(s, t = Date.now()) { const z = czekaKap(s, t), p = perlyZa(z); if (!z || s.p < p) return false; s.p -= p; s.kap = null; return true; }
function powrot(s, porazka, t = Date.now()) {
  const r = s.rejs, l = r.lup, k = porazka ? .4 : 1, o = { // po porazce zaloga ratuje czesc lupu
     g: Math.round(l.g * k), d: Math.round(l.d * k), p: Math.floor(l.p * k) }, brak = porazka ? 1 : Math.max(0, 1 - r.hp / maxHp(s)), c = czasKap(s, porazka, brak, r.wody || 1);
  s.kap = c >= MIN ? { od: t, do: t + c, sm: porazka ? 1 : 0 } : null; o.kap = s.kap; if (!porazka && r.byl.length) { o.sk = dajS(s, rzadS(r), t); dzien(s, 'rejs', 1, t); }
  s.g += o.g; s.d += o.d; s.p += o.p; s.rejs = null; return o;
}

/* ---------- walka ----------
 Rum: pierwsza tura jedna butelka, kazda nastepna o jedna wiecej, az do 10. Niewypity rum (do 2) przechodzi na nastepna ture.
 Karty zostaja w rece, a zagrane nie wracaja. Gdy talia sie skonczy, zamiast karty dobierasz Piesc */
const ZALOGA_MAX = 3, DOBOR = { start: 4, co: 2, max: 9 };
/* trudnosc, strojona przez testy3/miara.js: hp i ciosy wrogow na pierwszych wodach oraz przyrost na kolejnych (hpB: wladcy rosna wolniej, zeby walka trwala 5-9 tur);
 start: zanim padnie pierwszy wladca, wszyscy sa slabsi; szal: od tej tury wladca co ture dostaje sile, wiec nie da sie go przeczekac */
const SKALA = { hp: 1.5, a: 1.4, hpN: 1.15, hpB: .62, aN: .38, start: .88, szal: 9, szalS: 2 };
const dodaj = (o, e) => { for (const q in e) o[q] = typeof e[q] === 'number' && typeof o[q] === 'number' ? o[q] + e[q] : KOPIA(e[q]); return o; };
/* suma wszystkich zasad, ktore dzialaja na kapitana: klasa, mistrzostwo, talizmany, zestawy w talii, a w rejsie pamiatki i klatwy morz */
function zasady(s, obr) {
  const m = { gdy: [] }, r = !obr && s.rejs, l = [], kl = CECHY[s.kl], poz = mistrz(s).l, t = zestawy(s, r ? taliaR(s) : wTalii(s)); // karty wziete na jeden rejs tez licza sie do zestawow
  if (kl) l.push(kl.m, { hp: poz }, ...kl.mi.filter(q => poz >= q[0]).map(q => q[1]));
  for (const k of s.noszone) if (TALIZMANY[k]) l.push(TALIZMANY[k].m);
  for (const k in RODY) for (const [n, z] of RODY[k].b) if ((t[k] || 0) >= n) l.push(z);
  for (const d of DUETY) if (d.r.every(q => (t[q] || 0) >= DUET_ILE)) m.gdy.push(['du:' + d.r.join(':'), d.e, d.n]);
  for (const q of KAPRODY) if (q.kl === s.kl && (t[q.r] || 0) >= KAP_ILE) m.gdy.push([...q.m, q.n]);
  if (r) { for (const k of r.pam || []) if (PAMIATKI[k]) l.push(PAMIATKI[k].m); for (const k of r.kla || []) if (KLATWY[k]) l.push(KLATWY[k].m); }
  for (const z of l) for (const q in z) if (q === 'gdy') m.gdy.push(...z.gdy); else m[q] = (m[q] || 0) + z[q];
  return m; }
/* lista synergii talii dla ekranu: typ rod | duet | kapitan | lancuch | zaloga; r rody, ik symbol, ile z prog, akt czy dziala; w duecie cz: [[rod, ile, prog], ...]
 co: zapis gry albo lista kart (wtedy klasa osobno) */
function synergie(co, klasa) {
  const l = Array.isArray(co) ? co : co.rejs ? taliaR(co) : wTalii(co), kl = klasa || (Array.isArray(co) ? '' : co.kl), t = zestawy(null, l), o = [], ma = r => t[r] || 0;
  for (const r in RODY) { const R = RODY[r]; let nast = 0; for (const [prog, m] of R.b) { const akt = ma(r) >= prog; if (!akt && (nast++ || !ma(r))) continue; o.push({ id: r + prog, typ: 'rod', r: [r], ik: R.ik, n: R.n, o: opisM(m), ile: ma(r), prog, akt }); } }
  for (const d of DUETY) { const cz = d.r.map(r => [r, ma(r), DUET_ILE]); if (cz.every(c => c[1])) o.push({ id: d.id, typ: 'duet', r: d.r, ik: d.i, n: d.n, o: opisM({ gdy: [['du:' + d.r.join(':'), d.e]] }), ile: cz.reduce((a, c) => a + Math.min(DUET_ILE, c[1]), 0), prog: 2 * DUET_ILE, akt: cz.every(c => c[1] >= DUET_ILE), cz }); }
  for (const q of KAPRODY) if (q.kl === kl) o.push({ id: q.id, typ: 'kapitan', r: [q.r], ik: q.i, n: q.n, o: opisM({ gdy: [q.m] }), ile: ma(q.r), prog: KAP_ILE, akt: ma(q.r) >= KAP_ILE });
  for (const r in RODY) if (ma(r) > 1) o.push({ id: 'la-' + r, typ: 'lancuch', r: [r], ik: RODY[r].ik, n: RODY[r].la[0], o: `Trzecia karta ${RODY[r].d} w turze: ${opisE(RODY[r].la[1], 1).toLowerCase()}`, ile: ma(r), prog: 3, akt: ma(r) >= 3 });
  const z = new Set(l.filter(c => KARTY[c.k].typ === 'zaloga').map(c => c.k)).size; if (z) o.push({ id: ZGRANA.id, typ: 'zaloga', r: ['zaloga'], ik: ZGRANA.i, n: ZGRANA.n, o: `Trzy różne osoby na pokładzie, raz na walkę: ${opisE(ZGRANA.e, 1).toLowerCase()}`, ile: z, prog: ZGRANA.ile, akt: z >= ZGRANA.ile });
  return o.sort((a, b) => b.akt - a.akt || b.ile / b.prog - a.ile / a.prog); }
/* karta po ulepszeniach: 1 to wersja p, kazdy dalszy poziom dodaje 12% do liczb */
const ROSNIE = { d: 1, b: 1, h: 1, og: 1, kw: 1, pa: 1, rk: 1, zx: 1, kb: 1 };
const wzmocnij = (o, f) => { const w = {}; for (const q in o) { const v = o[q]; w[q] = q === 'bron' ? [Math.round(v[0] * f), v[1]] : q === 'rz' ? v.map(x => Math.round(x * f)) : q === 'moc' ? [v[0], wzmocnij(v[1], f)] : q === 'zal' ? wzmocnij(v, f) : ROSNIE[q] ? Math.round(v * f) : v; } return w; };
function rozpisz(c, kl) {
  const K = KARTY[c.k], f = 1 + .12 * Math.max(0, (c.u || 0) - 1), o = { w: wzmocnij(c.u ? K.p : K.w, f) };
  if (K.dla && K.dla[0] === kl) dodaj(o.w, K.dla[1]);
  if (K.war) { o.war = {}; for (const q in K.war) o.war[q] = Array.isArray(K.war[q]) ? [K.war[q][0], wzmocnij(K.war[q][1], f)] : wzmocnij(K.war[q], f); }
  if (K.te) o.te = wzmocnij(K.te, f); return o; }

const ZE_ZR = new Set(['cios', 'stan', 'oslona', 'lecz']);
function Walka(s, wr, op = {}) {
  const n = op.obr ? 1 + (op.obr - 1) * .5 : s.rejs ? s.rejs.n : 1, // napad to trzy fale bez leczenia, wiec rosnie wolniej niz rejs
    M = zasady(s, op.obr), L = q => M[q] || 0, kl = s.kl, moda = pasat(), sk = SKALA.a * (1 + SKALA.aN * (n - 1)) * (1 + L('wa') / 100), kol = fale(wr).slice(), mis = MISJE[op.mis] ? op.mis : '', pog = op.pog || (op.zn === 'mgla' ? 'noc' : ''), zn = op.zn || '', um = UMIEJ[kl], REKA = DOBOR.max - L('rek');
  const lekko = !op.obr && s.rejs && !s.rejs.bez && s.stat && !s.stat.b ? SKALA.start : 1;
  const zero = () => ({ b: 0, pa: 0, un: 0, si: 0, og: 0, kw: 0, na: 0, st: 0, wy: 0, kl: 0, ogl: 0 });
  const wrog = (typ, ile) => { const W = WROGOWIE[typ], hp = Math.round(W.hp * SKALA.hp * lekko * (pog === 'przyplyw' ? 1.15 : 1) * (zn === 'sztorm' ? 1.12 : 1) * (1 + L('whp') / 100) * (1 + (W.r === 'b' ? SKALA.hpB : SKALA.hpN) * (n - 1)) * (W.r === 'm' && ile > 2 ? .85 : 1)); return { typ, hp, max: hp, ...zero(), b: L('wb'), si: L('wsi'), kl: L('wkl') + (!op.obr && wodyR(s) === 2 ? 1 : 0), zn: W.start !== undefined ? W.start : Math.random() * (W.r === 'w' || W.r === 'm' ? W.z.length : 1) | 0, ruch: 0, sl: W.r === 'm' && ile > 2 ? .8 : 1 }; };
  const mh = maxHp(s, op.obr), w = { wr, w: [], cel: 0, fala: 0, fal: kol.length, obr: !!op.obr, g: { hp: s.rejs && !op.obr ? Math.max(1, Math.min(mh, s.rejs.hp) - (zn === 'klatwa' ? 3 : 0)) : mh, max: mh, ...zero() }, M,
    en: 0, enMax: 0, enCap: RUM.max, ze: 0, odl: 0, tan: 0, zagrane: 0, x2: 0, tura: 0, reka: [], stos: [], odrz: [], znik: [], zal: [], moce: [], zost: 0, bron: null, bronU: 0, um: 0, rodT: [], rodP: [], rodL: {}, syn: {}, zgr: 0, wybory: [], mis, pog, ileT: mis && MISJE[mis].ile || 0, nid: -1, zl: 0, pierwszy: true, koniec: null,
    licznik: { rody: {}, og: 0, kw: 0, co: 0, fi: 0, drogie: 0, bron: 0, zal: 0, noz: 0, krew: 0, lecz: 0, talia: zestawy(s), kart: wTalii(s).length } };
  let obca = 0, gleb = 0; // obca: trwa tura wroga; gleb: jak gleboko wyzwalacze wyzwalaja wyzwalacze
  Object.defineProperty(w, 'e', { get: () => w.w[w.cel] }); Object.defineProperty(w, 'typ', { get: () => w.e.typ }); Object.defineProperty(w, 'nazwa', { get: () => WROGOWIE[w.e.typ].n }); Object.defineProperty(w, 'wybor', { get: () => w.wybory[0] || null });
  w.stos = tasuj((op.obr ? wTalii(s) : taliaR(s)).map(c => ({ id: c.id, k: c.k, u: c.u, rejs: c.rejs })));
  // zdarzenia niosa migawke stanu, zeby ekran pokazywal walke krok po kroku
  w.migawka = () => KOPIA({ w: w.w.map((e, i) => ({ ...e, zam: e.hp ? w.zamiar(i) : {} })), g: w.g, cel: w.cel, en: w.en, enMax: w.enMax, enCap: w.enCap, zal: w.zal, moce: w.moce, zost: w.zost, bron: w.bron, bronU: w.bronU, tan: w.tan, x2: w.x2, um: w.um, tura: w.tura, fala: w.fala, fal: w.fal });
  const sta = w.sta = op.sta || null; let zr = ''; // zr: co teraz dziala (dla statystyk, staty.js)
  const ev = [], zd = o => { if (sta) { if (zr && ZE_ZR.has(o.t)) o.z = zr; sta.ev(o); } if (API.film) o.m = w.migawka(); ev.push(o); }; w.ev = () => ev.splice(0);
  const zywe = () => w.w.map((e, i) => i).filter(i => w.w[i].hp > 0), J = (kto, i) => kto === 'g' ? w.g : w.w[i];
  w.zywe = zywe; w.celuj = i => { if (w.w[i] && w.w[i].hp > 0) w.cel = i; };
  const stan = (kto, q, v, i = w.cel) => { const u = J(kto, i); if (!v || u.hp <= 0) return; u[q] += v; zd({ t: 'stan', kto, i, s: q, v }); };
  const oslona = (kto, v, i, q = 'b') => { J(kto, i)[q] += v; zd({ t: 'oslona', kto, i, v, q }); };
  const lecz = (kto, v, i) => { const u = J(kto, i), h = Math.min(v, u.max - u.hp); u.hp += h; zd({ t: 'lecz', kto, i, v: h }); if (kto === 'g' && h > 0) { w.licznik.lecz += h; wyzwol('lecz'); } };
  const ileZa = q => q === 'moc' ? w.moce.length : q === 'kl' ? w.g.kl : w.licznik[q] || 0;
  w.zamiar = (i = w.cel) => { const e = w.w[i]; if (e.ogl) return { ogl: 1 }; if (mis === 'zlodziej' && w.tura >= w.ileT) return { uc: 1 }; let z = WROGOWIE[e.typ].z; z = z[(e.ruch + e.zn) % z.length]; if (z.wez && zywe().length > 2) z = { b: 9, s: 1 }; const o = { ...z };
    if (z.a) { o.a = Math.max(1, Math.round(z.a * sk * lekko * e.sl)) + e.si; if (e.st) o.a = Math.floor(o.a * .75); if (e.og && L('ogA')) o.a = Math.floor(o.a * (1 - L('ogA') / 100)); if (w.g.wy) o.a = Math.floor(o.a * 1.5); o.n = z.n || 1; } for (const q of ['b', 'h', 'og', 'lw']) if (z[q]) o[q] = Math.round(z[q] * sk); return o; };
  w.groza = () => zywe().reduce((a, i) => { const z = w.zamiar(i); return a + (z.a || 0) * (z.n || 0); }, 0);
  const zeton = (k, u = 0, d) => { if (w.reka.length < REKA) w.reka.push({ id: w.nid--, k, u, ...d }); };
  const dob = k => { let brak = 0; while (k-- > 0 && w.reka.length < REKA) { if (w.stos.length) w.reka.push(w.stos.pop()); else brak++; } return brak; };
  // rodz: '' zwykly cios, 'og' ogien, 'kw' krwawienie, 'kl' kolce, 'kr' wlasna krew; wszystkie oprocz zwyklego omijaja oslone i pancerz
  const bij = (kto, v, rodz = '', i = w.cel, dod) => {
    const c = J(kto, i); if (c.hp <= 0) return 0; const przed = c.hp; let x = v;
    if (!rodz && !(dod && dod.prz)) for (const q of ['b', 'pa']) { const z = Math.min(c[q], x); c[q] -= z; x -= z; }
    c.hp = Math.max(0, c.hp - x); zd({ t: 'cios', kto, i, v: x, sur: v, rz: Math.min(x, przed), blok: x === 0 && v > 0, rodz, ...dod }); x = Math.min(x, przed); // zwraca, ile zycia naprawde ubylo
    if (kto === 'e' && (rodz === 'og' || rodz === 'kw')) w.licznik[rodz] += x;
    if (c.hp) return x; if (kto === 'g') { w.koniec = w.koniec || 'przegrana'; return x; }
    zd({ t: 'pada', i }); if (w.cel === i && zywe().length) w.cel = zywe()[0]; wyzwol('pada'); return x; };
  const namierz = (v, e) => { if (!e.na) return v; e.na--; return v + Math.min(15, v); };
  const wejdz = () => { const f = kol.shift(); w.fala++; w.w = f.map(t => wrog(t, f.length)); w.cel = 0; };
  const sprzatnij = () => { if (w.koniec || zywe().length) return false; if (!kol.length) { if (mis !== 'przetrwaj') { w.koniec = 'wygrana'; return true; } kol.push(los(GRUPY.filter(g => g.length === 2))); } wejdz(); zd({ t: 'fala' }); return true; };
  w.koszt = c => { const k = KARTY[c.k].k; return k === 'X' ? Math.max(1, w.en) : Math.max(0, k - w.tan - (k > 6 ? L('tan7') : 0)); };
  const bronK = [0, 0, 0, 1, 1, 2, 2, 3][s.b.kuznia] || 0; // Kuznia ostrzy ataki; Noz z reki zostaje przy swoich 3, inaczej garsc nozy wygrywa wszystko
  const mod = (c, d, e = w.e) => {
    const K = KARTY[c.k], at = K.typ === 'atak', tok = K.z && K.z[0] === 'tok'; d += (c.k === 'nozyk' ? 0 : s.sila + L('sila') + (at ? bronK : 0)) + w.g.si + (moda.includes(K.r) && !tok ? K.w.n ? 1 : PASAT.d : 0);
    if (c.k === 'ciecie') d += L('cio'); if (w.pierwszy && at) d += L('pier'); if (w.x2 && at) d *= 2; if (w.g.st) d = Math.floor(d * .75); if (e.wy) d = Math.floor(d * 1.5); return d; };
  // ktore warunki karty sa teraz spelnione: lista kluczy z WARUNKI
  w.warunki = c => { const q = KARTY[c.k].war; if (!q) return []; const po = w.en - w.koszt(c); return Object.keys(q).filter(k => ({ ok: !w.zagrane, co: w.zagrane > 0, fi: po <= 0, de: w.g.hp * 2 <= w.g.max, do: po >= q[k][0], sy: w.rodT.includes(q[k][0]) || w.rodP.includes(q[k][0]), ta: q.ta && (w.licznik.talia[q.ta[0][0]] || 0) >= q.ta[0][1], ra: Object.keys(w.licznik.rody).length >= q[k][0], pu: !w.stos.length })[k]); };
  // wartosci karty po uwzglednieniu warunkow, kapitana, talizmanow i stanow; i = wrog, na ktorego patrzymy
  w.licz = (c, i = w.cel) => {
    const K = KARTY[c.k], R = rozpisz(c, kl), o = R.w, e = w.w[i]; for (const q of w.warunki(c)) dodaj(o, Array.isArray(R.war[q]) ? R.war[q][1] : R.war[q]);
    if (o.rk2) o.d += o.rk2[1] * w.reka.filter(x => x !== c && KARTY[x.k].r === o.rk2[0]).length; if (o.ro) { const q = ['d', 'b', 'h', 'pa'].find(q => o[q]); if (q) o[q] += o.ro[1] * (w.licznik.rody[o.ro[0]] || 0); } if (o.za) { const q = ['d', 'b', 'h', 'pa'].find(q => o[q]); if (q) o[q] += Math.floor(o.za[1] * ileZa(o.za[0])); } if (o.kb) o.d += o.kb * w.zagrane; if (o.zs) o.d += w.zl / o.zs | 0; if (o.tar) o.d = w.g.b + o.tar - 1 + (o.b ? o.b + s.garda : 0); if (o.pax) o.d = w.g.pa + (o.pa || 0); if (o.bx) o.d = e.og * o.bx; if (o.kwx) o.d = e.kw * o.kwx; if (o.rk) o.d = o.rk * Math.max(1, w.reka.length - 1); if (o.zx) o.d = o.zx * w.zal.length;
    if (o.d) o.d = mod(c, o.d, e); if (o.px && e.hp * 2 <= e.max) o.d *= 2; if (o.rz) o.rz = o.rz.map(v => mod(c, v, e)); if (K.k === 'X') o.n = w.koszt(c); if (o.nk) o.n = w.zagrane + 1;
    if (o.b) o.b += s.garda + L('garda') + (moda.includes(K.r) ? PASAT.b : 0); if (o.bo) o.b += e.og; if (o.og) o.og += L('ogP'); if (o.kw) o.kw += L('kwP'); if (o.ogc) o.ogc += L('ogP'); if (o.kwc) o.kwc += L('kwP'); return o; };
  const dzialaj = (od = 0) => { for (let j = od; j < w.zal.length && zywe().length && !w.koniec; j++) { const { k, te, ...z } = w.zal[j]; zd({ t: 'zaloga', j, k }); efekt(z, { zal: k }); } };
  const zejdz = j => { const z = w.zal.splice(j, 1)[0]; zd({ t: 'schodzi', k: z.k, te: !!z.te }); if (z.te) efekt(z.te, { zal: z.k }); wyzwol('schodzi'); };
  const zaciag = (k, z, te) => {
    while (w.zal.length >= ZALOGA_MAX + L('zalM')) zejdz(0); if (w.koniec) return; z = { ...z }; const p = L('zalP') + (kl === 'her' ? s.lvl / 8 | 0 : 0); for (const q of ['d', 'b', 'h']) if (z[q]) z[q] += p;
    w.zal.push({ k, te, ...z }); w.licznik.zal++; zd({ t: 'zaciag', k }); wyzwol('zaciag');
    if (!w.zgr && zywe().length && new Set(w.zal.map(x => x.k)).size >= ZGRANA.ile) { w.zgr = 1; zd({ t: 'slowo', q: 'syn', n: ZGRANA.n }); efekt(ZGRANA.e, { z: '!zestaw' }); } };
  const wyzwol = h => { if (gleb > 2 || w.koniec) return; gleb++; for (const [q, e, n] of M.gdy) if (q === h && zywe().length && !w.koniec) { if (n) zd({ t: 'slowo', q: 'syn', n }); efekt(e, { z: '!zestaw' }); } for (const m of w.moce.slice()) if (m.h === h && zywe().length) { zd({ t: 'moc', k: m.k }); efekt(m.e, { z: '@' + m.k }); } gleb--; };
  const wypatrz = r => { const l = Object.keys(KARTY).filter(k => { const z = KARTY[k].z; return (!z || z[0] !== 'tok' && z[0] !== 'tr' && z[0] !== 'wo') && dozw(s, k) && (r === '*' || KARTY[k].r === r); }).map(k => [Math.random() * (1 + .4 * KARTY[k].q), k]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); w.wybory.push(l); };
  /* jedyny interpreter efektow. c: karta (liczby sa juz policzone przez licz), bez niej efekt jest surowy; D obrazenia na kazdego wroga */
  const efekt = (o, q = {}) => { const p = zr; zr = q.z || (q.c ? q.c.k : q.zal ? '@' + q.zal : '!inne'); try { efektW(o, q); } finally { zr = p; } };
  const efektW = (o, { c = null, D = null, cel0 = w.cel, zal = null } = {}) => {
    if (w.koniec) return; const p = c ? 0 : 1, dod = zal ? { zal } : c ? null : { kl: 1 }, kto = () => o.all ? zywe() : [o.rs ? los(zywe()) : w.w[cel0].hp > 0 ? cel0 : w.cel];
    if (o.kr) { const v = Math.min(o.kr, w.g.hp - 1); if (v) bij('g', v, 'kr'); w.licznik.krew += v; wyzwol('krew'); } if (o.ofi && w.zal.length) zejdz(0); if (o.ofa) for (let j = w.zal.length; j-- > 0 && !w.koniec;) zejdz(0);
    let wys = 0;
    if (o.d || o.rz) for (let j = 0; j < (o.n || 1) && zywe().length && !w.koniec; j++) for (const i of kto()) {
      let v = o.rz ? o.rz[0] + Math.random() * (o.rz[1] - o.rz[0] + 1) | 0 : D ? D[i] : o.d; if (c) v = namierz(v, w.w[i]); wys += bij('e', v, '', i, { j, prz: o.prz, ...dod });
      if (o.ogc) stan('e', 'og', o.ogc + p * L('ogP'), i); if (o.kwc) stan('e', 'kw', o.kwc + p * L('kwP'), i); if (c && w.w[i].kl && w.w[i].hp && j === (o.n || 1) - 1) bij('g', w.w[i].kl, 'kl'); }
    if (w.koniec) return; if (o.ssie && wys) lecz('g', Math.ceil(wys / 2));
    if (o.zab && w.w[cel0].hp <= 0) { w.en += o.zab[0]; zd({ t: 'energia', v: o.zab[0] }); dob(o.zab[1]); }
    if (o.kra && w.w[cel0].b) { const v = w.w[cel0].b; w.w[cel0].b = 0; zd({ t: 'kradnie', i: cel0 }); oslona('g', v); }
    if (c && KARTY[c.k].typ === 'atak') { w.pierwszy = false; w.x2 = 0; }
    for (const i of o.all ? zywe() : w.w[cel0].hp > 0 ? [cel0] : zywe().length && !c ? [w.cel] : []) {
      const e = w.w[i]; stan('e', 'na', o.na, i); if (o.og) stan('e', 'og', o.og + p * L('ogP'), i); if (o.ogx && e.og) stan('e', 'og', e.og * (o.ogx - 1), i); if (o.kw) stan('e', 'kw', o.kw + p * L('kwP'), i); if (o.kwm && e.kw) stan('e', 'kw', e.kw * (o.kwm - 1), i);
      stan('e', 'st', o.st, i); stan('e', 'wy', o.wy, i); stan('e', 'ogl', o.ogl, i); if (o.wyb && e.og) bij('e', e.og, 'og', i); }
    if (o.en) { if (obca) w.ze += o.en; else w.en += o.en; zd({ t: 'energia', v: o.en, potem: obca }); } if (o.ze) { w.ze += o.ze; zd({ t: 'energia', v: o.ze, potem: 1 }); } if (o.mx) { w.enMax = Math.min(w.enCap, w.enMax + o.mx); zd({ t: 'wzrost' }); } if (o.tn) w.tan += o.tn;
    if (o.b) oslona('g', o.b); if (o.ob && w.g.b) oslona('g', w.g.b * (o.ob - 1)); if (o.pa) oslona('g', o.pa, 0, 'pa'); if (o.h) lecz('g', o.h); stan('g', 'un', o.un); stan('g', 'si', o.si); stan('g', 'kl', o.kl); if (o.six) stan('g', 'si', w.g.si * (o.six - 1)); if (o.klx) stan('g', 'kl', w.g.kl * (o.klx - 1)); if (o.zost) { w.zost = 1; zd({ t: 'moc', k: 'tytan' }); }
    if (o.cz) { w.g.st = w.g.wy = w.g.og = 0; zd({ t: 'czysto' }); } if (o.x2) { w.x2 = 1; zd({ t: 'rozkaz' }); } if (o.zl) { w.zl += o.zl; zd({ t: 'zloto', v: o.zl }); }
    if (o.bron) { w.bron = { k: c ? c.k : 'noz', d: o.bron[0], n: o.bron[1] }; w.bronU = 0; zd({ t: 'bron', k: w.bron.k }); } if (o.bro) { if (w.bron) w.bron.d += o.bro; else w.bron = { k: 'noz', d: 2 + o.bro, n: 2 }; zd({ t: 'bron', k: w.bron.k }); }
    if (o.zal) zaciag(c.k, o.zal, rozpisz(c, kl).te); if (o.maj) zaciag('majtek', { d: 2 }, { dr: 1 }); if (o.zsi) { for (const z of w.zal) for (const q of ['d', 'b', 'h']) if (z[q]) z[q] += o.zsi; zd({ t: 'uczta' }); } for (let j = 0; j < (o.roz || 0); j++) dzialaj(); if (o.ro1) dzialaj(Math.max(0, w.zal.length - 1)); if (w.koniec) return;
    if (o.dn) { for (let j = 0; j < o.dn; j++) zeton('nozyk'); zd({ t: 'noze' }); } if (o.od) { const q = tasuj(w.odrz.slice()).slice(0, o.od); w.odrz = w.odrz.filter(x => !q.includes(x)); w.stos = tasuj(w.stos.concat(q)); zd({ t: 'wraca', v: q.length }); }
    if (o.dr) { dob(o.dr); if (!c) zd({ t: 'dobrane', v: o.dr }); } if (o.wz) for (const x of tasuj(w.reka.filter(x => !x.u)).slice(0, o.wz)) x.u = 1;
    if (o.ku) for (const x of w.reka.filter(x => KARTY[x.k].k !== 'X').sort((a, b) => KARTY[b.k].k - KARTY[a.k].k).slice(0, o.ku)) zeton(x.k, x.u); if (o.wyp) wypatrz(o.wyp); };
  /* synergie w turze: pierwsza karta rodu, trzecia karta rodu (lancuch) i duet dwoch rodow; kazda raz na ture, zetony (Noz, Moneta) sie nie licza */
  const synK = r => { const n = w.rodL[r] = (w.rodL[r] || 0) + 1; if (n === 1) wyzwol('p:' + r); if (n === 3 && zywe().length && !w.koniec) { zd({ t: 'slowo', q: 'syn', n: RODY[r].la[0] }); efekt(RODY[r].la[1], { z: '!zestaw' }); }
    for (const [h] of M.gdy) if (h.startsWith('du:') && !w.syn[h] && h.split(':').slice(1).every(q => w.rodL[q])) { w.syn[h] = 1; wyzwol(h); } };
  /* nazwy synergii, ktore odpali ta karta zagrana teraz (do podswietlenia) */
  w.iskry = c => { const K = KARTY[c.k], r = K.r; if (K.z && K.z[0] === 'tok') return []; const n = (w.rodL[r] || 0) + 1, l = []; if (n === 3) l.push(RODY[r].la[0]); for (const [h, , nz] of M.gdy) if (h === 'p:' + r && n === 1 || h.startsWith('du:') && !w.syn[h] && h.split(':').slice(1).every(q => q === r || w.rodL[q])) l.push(nz || HASLO(h)); return l; };
  w.graj = (i, cel) => {
    const c = w.reka[i]; if (!c || w.koniec || w.wybor) return false; const K = KARTY[c.k], cena = w.koszt(c); if (cena > w.en) return false;
    if (cel !== undefined) w.celuj(cel);
    if (sta) sta.reka(w.reka); const o = w.licz(c), war = w.warunki(c), cel0 = w.cel, okol = sta && { x2: w.x2, wy: w.e.wy, na: w.e.na, og: w.e.og, kw: w.e.kw, b: w.g.b, si: w.g.si, st: w.g.st, n: w.zagrane }, D = w.w.map((e, i) => o.d ? w.licz(c, i).d : 0), q = w.licznik;
    w.en -= cena; if (K.k !== 'X') w.tan = 0; w.reka.splice(i, 1); w.zagrane++; w.rodT.push(K.r); q.rody[K.r] = (q.rody[K.r] || 0) + 1; if (K.k > 5) q.drogie++; for (const x of war) if (x in q) q[x]++;
    zd({ t: 'karta', k: c.k, ...sta && { u: c.u, c: okol }, atak: K.typ === 'atak' || !!o.d, all: o.all }); for (const x of war) zd({ t: 'slowo', q: x }); efekt(o, { c, D, cel0 });
    if (c.k === 'nozyk') q.noz++;
    if (!w.koniec && zywe().length) {
      if (c.k === 'nozyk') wyzwol('noz'); wyzwol('karta'); wyzwol('r:' + K.r); if (!K.z || K.z[0] !== 'tok') synK(K.r); for (const h of new Set(M.gdy.map(x => x[0]).filter(h => h.startsWith('co:')))) if (w.zagrane % +h.slice(3) === 0) { zd({ t: 'klasa', v: +h.slice(3) }); wyzwol(h); }
      if (K.k > 5) wyzwol('droga'); if (!cena) wyzwol('zero'); if (war.includes('co')) wyzwol('kombo'); }
    if (o.moc) { w.moce.push({ k: c.k, h: o.moc[0], e: o.moc[1] }); zd({ t: 'moc', k: c.k }); }
    if (o.ec && !c.ec) zeton(c.k, c.u, { ec: 1 }); /* echo daje jedna kopie, kopia juz nie */ if (o.wr && c.id > 0) w.stos.splice(Math.random() * (w.stos.length + 1) | 0, 0, c); else if (c.id > 0) (o.ex ? w.znik : w.odrz).push(c); sprzatnij(); return true;
  };
  w.wybierz = j => { const l = w.wybory.shift(); if (!l) return false; zeton(l[j] || l[0]); zd({ t: 'dobrane', v: 1 }); return true; };
  w.mozeUm = () => !!um && !w.um && !w.koniec && !w.wybor && w.en > 0;
  w.umiej = cel => { if (!w.mozeUm()) return false; if (cel !== undefined) w.celuj(cel); w.um = 1; w.en--; zd({ t: 'umie', k: kl }); const e = um.e(um.v[umPoz(s)]); if (e.b) e.b += s.garda + L('garda'); efekt(e, { z: '!um' }); if (zywe().length) wyzwol('umiej'); sprzatnij(); return true; };
  // bron kapitana: raz na ture za darmo
  w.mozeBron = () => !!w.bron && !w.bronU && !w.koniec && !w.wybor;
  w.silaB = (e = w.e) => { if (!w.bron) return 0; let d = w.bron.d + s.sila + L('sila') + w.g.si; if (w.g.st) d = Math.floor(d * .75); if (e.wy) d = Math.floor(d * 1.5); return d; };
  w.tnij = cel => {
    if (!w.mozeBron()) return false; if (cel !== undefined) w.celuj(cel); const i = w.cel, e = w.e, k = w.bron.k; w.bronU = 1; w.licznik.bron++; zd({ t: 'ciosB', k }); zr = '@' + k; bij('e', namierz(w.silaB(), e), '', i, { bro: 1 }); zr = '';
    if (e.kl && e.hp) bij('g', e.kl, 'kl'); if (--w.bron.n <= 0) { w.bron = null; zd({ t: 'peka' }); } if (zywe().length) wyzwol('bron'); sprzatnij(); return true; };
  w.zapas = () => Math.min(RUM.zapas + L('zapas'), w.en);
  const ruchy = () => { // ruch wszystkich wrogow; przy starcie z drugiej reki wrog uderza pierwszy
    for (const i of zywe()) {
      const e = w.w[i]; if (e.hp <= 0) continue; if (e.kw) { bij('e', e.kw, 'kw', i); if (e.hp <= 0) continue; } const z = w.zamiar(i); e.b = 0; e.ruch++; let ran = 0;
      if (z.uc) { w.koniec = 'uciekl'; zd({ t: 'ucieka', i }); return; } if (z.ogl) { e.ogl--; zd({ t: 'ogluszony', i }); } else if (!z.a) zd({ t: 'ruchW', an: z.an, i });
      if (z.a) for (let j = 0; j < z.n && !w.koniec && e.hp > 0; j++) { zd({ t: 'atakW', an: z.an, i, j, n: z.n }); if (w.g.un) { w.g.un--; zd({ t: 'unik' }); continue; } const u = bij('g', z.a, '', undefined, { prz: z.prz }); ran += u; if (z.ssie && u) lecz('e', u, i); if (w.g.kl && !w.koniec) bij('e', w.g.kl, 'kl', i); }
      if (w.koniec) return; if (ran) wyzwol('cios'); if (e.hp <= 0) continue; if (z.boom) { e.hp = 0; zd({ t: 'pada', i }); if (w.cel === i && zywe().length) w.cel = zywe()[0]; continue; }
      if (z.b) oslona('e', z.b, i); if (z.h) lecz('e', z.h, i); if (z.lw) for (const q of zywe()) if (w.w[q].hp < w.w[q].max) lecz('e', z.lw, q); stan('e', 'si', z.s, i); stan('e', 'kl', z.kl, i);
      for (const q of ['st', 'wy', 'og']) stan('g', q, z[q]); if (z.kk) { const q = w.stos.splice(-Math.min(z.kk, w.stos.length)); if (z.kk && q.length) { w.odrz.push(...q); zd({ t: 'zjada', v: q.length, i }); } } if (z.ze) { w.ze -= z.ze; zd({ t: 'energia', v: -z.ze, potem: 1 }); }
      if (z.wez) { let m = w.w.findIndex(x => x.hp <= 0); const nowy = wrog(z.wez, 3); if (m < 0) m = w.w.push(nowy) - 1; else w.w[m] = nowy; zd({ t: 'przyzwany', i: m }); }
      if (WROGOWIE[e.typ].r === 'b' && w.tura >= SKALA.szal) { if (!e.szal) { e.szal = 1; zd({ t: 'slowo', q: 'syn', n: 'Szał władcy' }); } stan('e', 'si', SKALA.szalS, i); }
      if (e.st) e.st--; if (e.wy) e.wy--; if (L('wh') && e.hp < e.max) lecz('e', L('wh'), i);
      if (e.og) { bij('e', e.og, 'og', i); e.og = Math.max(0, e.og - (L('ogS') ? 1 : 2)); }
    }
  };
  const start = () => {
    obca = 0; w.tura++; w.um = 0; w.bronU = 0; w.rodP = w.rodT; w.rodT = []; w.rodL = {}; w.syn = {}; if (!w.zost) w.g.b = kl === 'pan' ? Math.min(15, w.g.b >> 1) : 0; w.enMax = w.tura === 1 ? RUM.start + (pog === 'przyplyw' ? 1 : 0) + (zn === 'wiatr' ? 1 : 0) : Math.min(w.enCap, w.enMax + RUM.krok);
    w.en = w.tura === 1 && L('rumK') ? 0 : Math.max(1, w.enMax + w.odl + w.ze); w.ze = w.odl = 0; w.zagrane = 0; w.x2 = 0; w.pierwszy = true;
    const brak = dob(w.tura === 1 ? (w.mull ? (w.drugi ? 4 : 3) : DOBOR.start) + L('dob0') + (s.b.plac > 3 ? 1 : 0) : DOBOR.co + L('dobT')); for (let i = 0; i < Math.min(2, brak); i++) zeton('piesc'); if (brak) zd({ t: 'pusto' }); if (w.tura === 1) wyzwol('start'); wyzwol('tura'); if (w.tura > 1) sprzatnij(); };
  const dotrwal = () => { if (mis !== 'przetrwaj' || w.tura < w.ileT || w.koniec) return false; w.koniec = 'wygrana'; return true; };
  w.tura_wroga = () => {
    if (w.koniec) return; if (sta) sta.reka(w.reka); while (w.wybor) w.wybierz(0); w.odl = w.zapas(); w.en -= w.odl; if (w.odl) { zd({ t: 'rozped', v: w.odl }); wyzwol('toast'); }
    w.reka = w.reka.filter(c => c.k !== 'piesc' && !c.ec); // piesci i echa nie odklada sie na pozniej
    dzialaj(); if (sprzatnij()) { if (!w.koniec) dotrwal() || start(); return; } // nowa fala nie atakuje w turze, w ktorej wchodzi
    obca = 1; if (w.g.og) { bij('g', w.g.og, 'og'); w.g.og = Math.max(0, w.g.og - 2); if (w.koniec) return; } if (w.g.st) w.g.st--;
    const bylWy = w.g.wy;
    ruchy(); if (w.koniec) return;
    if (pog === 'burza') { const n2 = zywe(), i = Math.random() * (n2.length + 1) | 0; if (i < n2.length) { zd({ t: 'piorun', kto: 'e', i: n2[i] }); bij('e', Math.round(7 * (1 + SKALA.hpN * (n - 1))), '', n2[i]); } else { zd({ t: 'piorun', kto: 'g' }); bij('g', Math.round(5 * (1 + SKALA.aN * (n - 1)))); } if (w.koniec) return; }
    if (bylWy && w.g.wy) w.g.wy--; sprzatnij(); if (!w.koniec) dotrwal() || start();
  };
  w.mull = !!op.mull; w.drugi = op.mull ? (op.drugi !== undefined ? !!op.drugi : Math.random() < .5) : false;
  /* reka startowa: odrzucone karty wracaja do talii, w ich miejsce nowe; potem zwykle dobranie tury, a kto zaczyna drugi, dostaje Monete i przyjmuje pierwszy cios */
  w.potwierdz = (ids = []) => { if (!w.mull || w.koniec) return false; w.mull = false; const odd = w.reka.filter(c => ids.includes(c.id) && c.id > 0); w.reka = w.reka.filter(c => !odd.includes(c)); dob(odd.length); w.stos = tasuj(w.stos.concat(odd)); dob(1); zd({ t: 'reka', v: odd.length });
    if (w.drugi) { zeton('moneta'); obca = 1; ruchy(); obca = 0; if (!w.koniec) { sprzatnij(); for (const e of w.w) e.b = 0; } } return true; };
  wejdz(); if (kl === 'her') w.zal.push({ k: 'malpka', d: 2 + L('zalP') + (s.lvl / 8 | 0) });
  const o = [0, 4, 7, 12, 15, 18, 21, 25][s.b.bateria]; if (op.obr && garnizon(s)) w.zal.push({ k: 'garnizon', d: garnizon(s) }); start(); if (op.obr) w.g.b += 4 * s.b.straznica; if (o && zywe().length) { bij('e', op.obr ? o * 2 : o, '', zywe()[0], { bateria: 1 }); } sprzatnij(); return w; // efekt na start walki tez moze polozyc cala fale
}
function poWalce(s, w) { const r = s.rejs; r.hp = Math.min(maxHp(s), w.g.hp + [0, 3, 5, 8, 10, 12, 14, 16][s.b.tawerna] + (zasady(s).odp || 0) + (r.zn === 'lawica' ? 5 : 0) + (wodyR(s) === 1 ? 4 : 0)); if (r.zn === 'klatwa') r.lup.p++; if (wodyR(s) === 3) r.lup.p++; r.lup.g += w.zl; s.stat.w++; }

const API = { coKufer, odbierzK, kartyW, lupW, nowaKW, WODY_E, LV_K, lvW, wladcaW, dalejW, ZNAKI, WIDMO, CELE_D, celeD, dzien, odbierzD, nagD, SKRZ, SLOTY, rzadS, czasS, otwieraS, dajS, otworzS, gotowaS, przyspieszS, odbierzS, ofertaR, wezR, taliaR, czekaKap, leczKap, czasKap, samaObrona, budT, STYLE, ZMIANA, styl, doPostawienia, przebuduj, GX, GY, OBSZ, ROZM, OBRONY, rozm, mapaZaj, wolneM, szukajM, przesun, ustawNa, budujO, ulepszO, czemuNieO, czemuNieUO, ileO, limitO, zburzO, ulepszMury, kosztO, czasO, ladT, RODB, budK, DAJE67, NAPAD, silaA, garnizon, kradna, wabikZa, zwab, obrona, poObronie, nowyNapad, podbite, plac, tasuj, GODZ, PODATEK, noweKarty, migruj, tik, czemuNie, czasB, perlyZa, wBud, wolniC, przyspiesz, przerwij, ileC, maxB, DOMY, PRACA, MAXB, miejsca, poj, bilans, syci, zajeci, wolniM, naMorzu, naNowego, praca, TRASY, CZESCI, kosztCz, statek, hpSt, ulepszSt, prowiant, tempo, ryzyko, wyprawaNie, wyprawa, stanW, zawroc, odbierzW, kosztNap, napraw, ktoryCel, nagrodaC,  UMIEJ, UM_POZIOM, umPoz, POCH, MISJE, POGODA, DOBOR, dozw, wTalii, stworz, trofea, ilePosiada, typW, nrZd, mnoznik, zdarzenie, CENA_K, CENA_H, kasa, kup, leczKup, KLASY, GRUPY, STRAZ, SKALA, bazowa, limit, zestawy, czemuT, doTalii, zTalii, zapiszT, wezT, nowaT, usunT, ulozT, rozb, rozbij, nadmiar, wykujNie, wykuj, otworz, pasat, pasatDo, mistrz, slawa, noweZlec, mozeZmienic, zmienZlec, rozlicz, nGl, startGl, pamDo, wezPam, bezkres, glebiej, rozpisz, zasady, synergie, ulepszNie, ZALOGA_MAX, klasowa, wybierzKlase, fale, film: false, WODY, BOSSY, opisBud, KARTY, BUDYNKI, ...DANE, WROGOWIE, RZEDY, WEZLY, ZDARZENIA, CELE, TALIA_MIN, TALIA_MAX, KOPIA, los, nowa, maxHp, xpDo, dodajXp, stac, mozna, buduj, urobek, zbierz, pula, oferta, dodajKarte, kosztUl, ulepsz, losujTal, wyplyn, lup, dalej, powrot, Walka, poWalce };
if (typeof module !== 'undefined') module.exports = API; else root.S = API;
})(typeof window !== 'undefined' ? window : globalThis);

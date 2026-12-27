/* DANE gry karcianej: rody, slowa kluczowe, talizmany, pamiatki, klatwy morz, zlecenia, slawa.
 Wszystko opisane tym samym jezykiem efektow co karty (karty.js), wiec silnik ma jeden interpreter, a opisy robia sie same.
 Efekt to obiekt { klucz: liczba }. Zasada (m) to liczby stale + gdy: [[haslo, efekt]], np. ['tura', { h: 3 }], ['r:proch', { og: 1 }], ['co:3', { d: 6 }] */
(function (root) {
const ile = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 11 || n % 100 > 14) ? b : c}`;
const kart = n => ile(n, 'kartę', 'karty', 'kart'), zn = v => v > 0 ? '+' + v : '' + v;
/* zakres ma znaczenie tylko tam, gdzie efekt trafia wroga */
const RUM = { start: 1, krok: 1, max: 10, zapas: 2 };

/* k kolor, b zestawy: tyle kart rodu w talii daje taka zasade, la lancuch: trzecia karta rodu w jednej turze (dziala w kazdej talii) */
const RODY = {
  proch:  { n: 'Proch', d: 'Prochu', k: '#e0522e', ik: 'ogien', o: 'Ogień i wybuchy', b: [[5, { ogP: 1 }], [9, { gdy: [['start', { og: 5, all: 1 }]] }], [13, { gdy: [['p:proch', { og: 4, all: 1 }]] }]], la: ['Reakcja łańcuchowa', { d: 6, all: 1 }] },
  ostrze: { n: 'Ostrza', d: 'Ostrzy', k: '#b22a48', ik: 'krew', o: 'Broń, noże i krwawienie', b: [[5, { gdy: [['start', { bron: [2, 3] }]] }], [9, { kwP: 1 }], [13, { gdy: [['p:ostrze', { d: 6, kw: 1 }]] }]], la: ['Krwawa seria', { kw: 3 }] },
  zelazo: { n: 'Żelazo', d: 'Żelaza', k: '#51677f', ik: 'pancerz', o: 'Osłona i pancerz', b: [[5, { gdy: [['start', { pa: 5 }]] }], [9, { gdy: [['tura', { pa: 2 }]] }], [13, { gdy: [['tura', { kl: 1 }]] }]], la: ['Mur tarcz', { pa: 6 }] },
  morze:  { n: 'Morze', d: 'Morza', k: '#1487b8', ik: 'fala', o: 'Dobieranie kart i wielkie fale', b: [[5, { gdy: [['start', { dr: 1 }]] }], [9, { gdy: [['r:morze', { b: 3 }]] }], [13, { gdy: [['p:morze', { en: 1 }]] }]], la: ['Wielki przypływ', { dr: 2 }] },
  rum:    { n: 'Rum', d: 'Rumu', k: '#c07a1c', ik: 'rum', o: 'Leczenie i ryzyko na krawędzi', b: [[5, { gdy: [['start', { en: 1 }]] }], [9, { gdy: [['tura', { h: 3 }]] }], [13, { gdy: [['tura', { en: 1 }]] }]], la: ['Następna kolejka', { en: 2 }] },
  zaloga: { n: 'Załoga', d: 'Załogi', k: '#2f8a52', ik: 'zaloga', o: 'Ludzie, którzy walczą co turę', b: [[5, { gdy: [['start', { maj: 1 }]] }], [9, { zalP: 1 }], [13, { zalM: 1 }]], la: ['Wszystkie ręce', { roz: 1 }] },
  klatwa: { n: 'Klątwa', d: 'Klątwy', k: '#7141a3', ik: 'strach', o: 'Osłabianie wrogów i mroczne pakty', b: [[5, { gdy: [['start', { st: 1, all: 1 }]] }], [9, { gdy: [['start', { kw: 2, all: 1 }]] }], [13, { gdy: [['tura', { kw: 1, all: 1 }]] }]], la: ['Litania', { st: 1, wy: 2, all: 1 }] },
  skarb:  { n: 'Skarb', d: 'Skarbu', k: '#a8871a', ik: 'g', o: 'Rum, dobieranie i tanie karty', b: [[5, { gdy: [['start', { tn: 2 }]] }], [9, { gdy: [['start', { wyp: '*' }]] }], [13, { gdy: [['p:skarb', { dr: 1, tn: 1 }]] }]], la: ['Złota passa', { dr: 1, tn: 2 }] }
};
/* duety: po DUET_ILE kart obu rodow w talii; raz na ture, gdy zagrasz karty obu rodow. r rody, i symbol, e efekt */
const DUET_ILE = 4, DUETY = [
  { id: 'grog', n: 'Wybuchowy grog', r: ['proch', 'rum'], i: 'ogien', e: { og: 4, all: 1 } },
  { id: 'kule', n: 'Złote kule', r: ['proch', 'skarb'], i: 'g', e: { d: 8 } },
  { id: 'dzialo', n: 'Okute działo', r: ['proch', 'zelazo'], i: 'pancerz', e: { d: 4, b: 5 } },
  { id: 'fechtunek', n: 'Pijany fechtunek', r: ['ostrze', 'rum'], i: 'rum', e: { d: 6, h: 2 } },
  { id: 'abordaz', n: 'Na abordaż!', r: ['ostrze', 'zaloga'], i: 'zaloga', e: { d: 3, ro1: 1 } },
  { id: 'krew', n: 'Klątwa krwi', r: ['ostrze', 'klatwa'], i: 'krew', e: { kw: 2 } },
  { id: 'straz', n: 'Żelazna straż', r: ['zelazo', 'zaloga'], i: 'pancerz', e: { pa: 5 } },
  { id: 'fala', n: 'Pancerna fala', r: ['zelazo', 'morze'], i: 'fala', e: { d: 4, b: 5 } },
  { id: 'topielcy', n: 'Zew topielców', r: ['morze', 'klatwa'], i: 'strach', e: { d: 3, st: 1, all: 1 } },
  { id: 'glebiny', n: 'Skarb z głębin', r: ['morze', 'skarb'], i: 'fala', e: { dr: 1 } },
  { id: 'szanty', n: 'Szanty do rana', r: ['rum', 'zaloga'], i: 'rum', e: { h: 4, zsi: 1 } },
  { id: 'zloto', n: 'Przeklęte złoto', r: ['klatwa', 'skarb'], i: 'g', e: { wy: 1, d: 4 } }
];
/* kapitan i jego dwa rody: od KAP_ILE kart rodu w talii */
const KAP_ILE = 6, KAPRODY = [
  { id: 'ogn1', kl: 'ogn', r: 'proch', n: 'Mistrz ognia', i: 'ogien', m: ['p:proch', { og: 3 }] }, { id: 'ogn2', kl: 'ogn', r: 'rum', n: 'Gorzelnik', i: 'rum', m: ['p:rum', { og: 4 }] },
  { id: 'abd1', kl: 'abd', r: 'ostrze', n: 'Szybkie ręce', i: 'krew', m: ['p:ostrze', { dn: 1 }] }, { id: 'abd2', kl: 'abd', r: 'skarb', n: 'Kieszonkowiec', i: 'g', m: ['p:skarb', { dn: 1, b: 2 }] },
  { id: 'pan1', kl: 'pan', r: 'zelazo', n: 'Żywy taran', i: 'pancerz', m: ['p:zelazo', { d: 5 }] }, { id: 'pan2', kl: 'pan', r: 'morze', n: 'Wilk morski', i: 'fala', m: ['p:morze', { d: 5 }] },
  { id: 'her1', kl: 'her', r: 'zaloga', n: 'Urodzony dowódca', i: 'zaloga', m: ['zaciag', { ro1: 1 }] }, { id: 'her2', kl: 'her', r: 'klatwa', n: 'Kapitan umarłych', i: 'strach', m: ['p:klatwa', { ro1: 1 }] }
];
/* zaloga + zaloga: trzy rozne osoby naraz na pokladzie, raz na walke */
const ZGRANA = { id: 'zgrana', n: 'Zgrana załoga', i: 'zaloga', ile: 3, e: { zsi: 1, roz: 1 } };
/* l limit kopii w talii, w waga w losowaniu, rozb bursztyn za rozbicie, two cena wykucia */
const RZAD = [
  { n: 'Zwykła', l: 3, w: 60, rozb: 5, two: 25 }, { n: 'Rzadka', l: 3, w: 30, rozb: 12, two: 60 },
  { n: 'Epicka', l: 2, w: 12, rozb: 35, two: 150 }, { n: 'Legendarna', l: 1, w: 3, rozb: 100, two: 400 }
];
const WARUNKI = {
  ok: { n: 'Okrzyk bojowy', o: 'Okrzyk bojowy: działa, gdy to Twoja pierwsza karta w turze.' },
  co: { n: 'Kombo', o: 'Kombo: działa, gdy w tej turze zagrałeś już inną kartę.' },
  fi: { n: 'Finał', o: 'Finał: działa, gdy po zagraniu nie zostaje Ci ani jedna butelka rumu.' },
  de: { n: 'Desperacja', o: 'Desperacja: działa, gdy masz najwyżej połowę życia.' },
  do: { n: 'Zapas', o: 'Zapas: działa, gdy po zagraniu zostaje Ci co najmniej tyle rumu. Niczego nie dopłacasz.' },
  sy: { n: 'Synergia', o: 'Synergia: działa, gdy w tej albo w poprzedniej turze zagrałeś kartę wskazanego rodu.' },
  ta: { n: 'W talii', o: 'W talii: działa, gdy w całej talii masz co najmniej tyle kart wskazanego rodu.' },
  ra: { n: 'Różne rody', o: 'Różne rody: działa, gdy w tej walce zagrałeś już karty z tylu różnych rodów.' },
  pu: { n: 'Pusta talia', o: 'Pusta talia: działa, gdy nie masz już czego dobierać.' }
};
/* kolejnosc tu to kolejnosc na karcie; null = nic nie pisze (opisuje to inny klucz). s: slowniczek */
const kogo = o => o.all ? ' wszystkim' : '';
/* za: [co, ile]: karta rosnie za to, co zebralo sie w walce; liczniki prowadza silnik.js i pvp.js */
const ZA = { noz: () => 'każdy zagrany Nóż', krew: () => 'każde życie zabrane przez własne karty', lecz: v => `każde ${v} wyleczone życia`, zal: () => 'każdą osobę przyjętą do załogi', moc: () => 'każdą działającą moc', kl: () => 'każdy Twój kolec' };
const EFEKTY = {
  kr: [v => `Strać ${v} życia`],
  d: [(v, o) => o.kb || o.zs || o.nk && !(o.n > 1) ? o.nk ? `Zadaj ${v} za każdą kartę w turze` : `Zadaj ${v}${kogo(o)}` : `Zadaj ${v}${o.n > 1 ? ` × ${o.n}` : ''}${kogo(o)}${o.rs ? ' losowo' : ''}`],
  rz: [v => `Zadaj ${v[0]}–${v[1]}`, 'Obrażenia losują się przy zagraniu.'],
  tar: [(v, o) => o.d ? '' : `Zadaj${kogo(o)} ${o.all ? 'całą osłonę' : 'tyle, ile masz osłony'}${v > 1 ? ` ${zn(v - 1)}` : ''}`, 'Osłony nie tracisz.'],
  pax: [(v, o) => o.d ? '' : 'Zadaj tyle, ile masz pancerza', 'Pancerza nie tracisz.'],
  bx: [(v, o) => o.d ? '' : `Zadaj ${v} × ogień wroga`, 'Najpierw podpal wroga. Im większy ogień, tym większy wybuch.'],
  kwx: [(v, o) => o.d ? '' : `Zadaj ${v} × krwawienie wroga`, 'Najpierw rozkrwaw wroga, potem dobij go tą kartą.'],
  rk: [(v, o) => o.d ? '' : `Zadaj ${v} za każdą inną kartę w ręce`, 'Im pełniejsza ręka, tym mocniej bije.'],
  zx: [(v, o) => o.d ? '' : `Zadaj ${v} za każdego z załogi`, 'Liczy się załoga, którą masz teraz na pokładzie.'],
  n: [(v, o) => o.d || o.rz || o.kb || o.kwc || o.ogc ? '' : `Ciosy +${v}`], all: [() => ''], rs: [() => '', 'Każdy cios trafia losowego wroga.'],
  nk: [() => '', 'Zagraj ją na koniec tury: jeden cios za każdą kartę, razem z nią samą.'],
  prz: [() => 'Przebija', 'Przebija: cios trafia prosto w życie, osłona wroga nic nie daje.'],
  px: [() => '×2 w rannego', 'Podwójne obrażenia, gdy wrogowi została najwyżej połowa życia.'],
  kb: [v => `+${v} za kartę przed nią`, 'Zagraj ją na koniec tury: rośnie z każdą wcześniejszą kartą.'],
  za: [v => `+${v[1] < 1 ? 1 : v[1]} za ${ZA[v[0]](v[1] < 1 ? 1 / v[1] : 1)}`, 'Liczy się od początku walki, więc im później ją zagrasz, tym jest mocniejsza.'],
  rk2: [v => `+${v} za każdą kartę ${RODY[v[0]].d} w ręce`.replace(`+${v} `, `+${v[1]} `), 'Każdy cios rośnie z kartami tego rodu, które trzymasz w ręce.'],
  ro: [v => `+${v[1]} za każdą zagraną kartę ${RODY[v[0]].d}`, 'Rośnie przez całą walkę: liczą się karty tego rodu zagrane przed nią.'],
  zs: [v => `+1 za każde ${v} złota z tej walki`, 'Liczy się złoto, które karty dały Ci w tej walce.'],
  ssie: [() => 'Leczy pół ciosu', 'Leczysz się o połowę obrażeń, które naprawdę zadasz.'],
  ogc: [v => `Każdy cios podpala za ${v}`], kwc: [v => `Każdy cios: krwawienie ${v}`],
  zab: [v => `Za zabicie: rum +${v[0]}, dobierz ${kart(v[1])}`, 'Nagroda należy się tylko za wykończenie wroga tą kartą.'],
  bron: [v => `Broń ${v[0]} na ${ile(v[1], 'cios', 'ciosy', 'ciosów')}`, 'Broń trzyma kapitan. Raz na turę uderzasz nią za darmo: stuknij jej znaczek. Nowa broń zastępuje starą.'],
  bro: [v => `Broń +${v}`, 'Wzmacnia broń w ręku. Jeśli jej nie masz, dostajesz nóż na 2 użycia.'],
  b: [(v, o) => `Osłona ${v}`, 'Osłona pochłania ciosy do Twojej następnej tury.'],
  bo: [() => '+ ogień wroga', 'Im mocniej płonie wybrany wróg, tym większa osłona.'],
  ob: [() => 'Podwój osłonę', 'Zagraj ją, gdy masz już sporo osłony.'],
  pa: [v => `Pancerz ${v}`, 'Pancerz działa jak osłona, ale nie znika między turami.'],
  un: [v => v > 1 ? `Unik ×${v}` : 'Unik', 'Unik: następny cios wroga w ogóle w Ciebie nie trafi.'],
  kra: [() => 'Ukradnij osłonę', 'Cała osłona wybranego wroga przechodzi na Ciebie.'],
  zost: [() => 'Osłona już nie znika', 'Do końca walki osłona zostaje między turami.'],
  h: [v => `Ulecz ${v}`],
  na: [(v, o) => `Namiar${v > 1 ? ` ×${v}` : ''}${o.d ? '' : kogo(o)}`, 'Namiar: następny cios w tego wroga zadaje podwójne obrażenia, najwyżej 15 więcej.'],
  og: [(v, o) => `Ogień ${v}${o.d ? '' : kogo(o)}`, 'Ogień pali wroga po jego turze, potem słabnie.'],
  ogx: [v => `Ogień wroga ×${v}`],
  wyb: [() => 'Ogień wybucha', 'Po podpaleniu każdy wróg dostaje od razu tyle obrażeń, ile ma ognia.'],
  kw: [(v, o) => `Krwawienie ${v}${o.d ? '' : kogo(o)}`, 'Krwawienie rani wroga przed każdym jego ruchem i nie słabnie. Osłona nic na nie nie daje.'],
  kwm: [v => `Krwawienie wroga ×${v}`],
  wy: [(v, o) => `Wyłom ${v}${o.d ? '' : kogo(o)}`, 'Wyłom: cel dostaje o połowę więcej obrażeń przez tyle tur.'],
  st: [(v, o) => `Strach ${v}${o.d ? '' : kogo(o)}`, 'Strach: cel zadaje o ćwierć mniej obrażeń przez tyle tur.'],
  ogl: [(v, o) => o.all ? 'Ogłusz wszystkich' : 'Ogłusz wroga', 'Ogłuszony wróg traci następny ruch.'],
  si: [v => `Siła +${v}`, 'Siła zwiększa każdy cios do końca walki.'],
  kl: [v => `Kolce ${v}`, 'Kolce ranią wroga przy każdym jego ciosie, do końca walki.'],
  six: [() => 'Podwój siłę'], klx: [() => 'Podwój kolce', 'Najpierw zbierz kolce, potem zagraj tę kartę.'],
  zal: [z => `Co turę: ${opisE(z, 1).toLowerCase()}`, 'Członek załogi zostaje do końca walki. Na pokładzie mieści się 3, czwarty zastępuje najstarszego.'],
  ofi: [() => 'Poświęć najstarszego z załogi', 'Schodzi z pokładu i od razu działa jego testament.'],
  ofa: [() => 'Poświęć całą załogę', 'Wszyscy schodzą z pokładu i działa testament każdego z nich.'],
  zsi: [v => `Siła załogi +${v}`, 'Wzmacnia załogę, którą masz teraz na pokładzie.'],
  roz: [v => v > 1 ? 'Załoga działa ×2' : 'Załoga działa', 'Cała załoga działa natychmiast, a potem jeszcze raz na koniec tury.'],
  ro1: [() => 'Najnowszy z załogi działa od razu'],
  maj: [() => 'Majtek wchodzi na pokład'],
  moc: [v => `${HASLO(v[0])}: ${opisE(v[1], 1).toLowerCase()}`, 'Działa do końca walki.'],
  x2: [() => 'Kolejny atak ×2', 'Pierwszy atak zagrany po tej karcie zada podwójne obrażenia.'],
  cz: [() => 'Zdejmij złe stany', 'Zdejmuje z Ciebie ogień, strach i wyłom.'],
  mx: [v => `Rum rośnie szybciej: +${v}`, 'Od następnej tury masz o 1 butelkę więcej, do końca walki.'],
  en: [v => `Rum +${v}`, 'Rum dostajesz od razu.'],
  ze: [v => `Rum +${v} za turę`, 'Dodatkowy rum przyjdzie na początku następnej tury.'],
  tn: [v => `Następna karta tańsza o ${v}`],
  dn: [v => `+${ile(v, 'nóż', 'noże', 'noży')}`, 'Nóż nic nie kosztuje, zadaje 3 i znika po walce.'],
  dr: [v => `Dobierz ${kart(v)}`, 'Dobierasz od razu. Pusta talia już nic nie da.'],
  wyp: [v => v === '*' ? 'Wypatrz kartę' : `Wypatrz kartę ${RODY[v].d}`, 'Wypatrz: widzisz 3 karty, jedną bierzesz do ręki. Także taką, której jeszcze nie masz.'],
  ku: [v => `Skopiuj ${ile(v, 'kartę', 'karty', 'kart')} z ręki`, 'Kopie są z najdroższych kart, jakie trzymasz, i znikają po walce.'],
  wz: [v => `Ulepsz ${ile(v, 'kartę', 'karty', 'kart')} w ręce`, 'Ulepszenie działa do końca walki.'],
  od: [v => `Odzyskaj ${kart(v)}`, 'Wracają losowe karty, które już zagrałeś w tej walce.'],
  wr: [() => 'Wraca do talii', 'Po zagraniu wtasowuje się z powrotem do talii.'],
  ec: [() => 'Echo', 'Echo: po zagraniu kopia wraca do ręki i możesz zagrać ją znowu w tej samej turze.'],
  zl: [v => `Złoto +${v}`], ex: [() => '', 'Działa raz na walkę.']
};
const HASLA = { start: 'Na początku walki', tura: 'Co turę', karta: 'Po każdej karcie', pada: 'Gdy wróg padnie', umiej: 'Po użyciu mocy klasy', zaciag: 'Gdy ktoś dołącza do załogi', krew: 'Gdy własna karta zabiera Ci życie', toast: 'Gdy zostawisz rum na potem', cios: 'Gdy wróg Cię zrani', bron: 'Po ciosie bronią', droga: 'Po karcie za 6 lub więcej', zero: 'Po karcie za 0', kombo: 'Gdy zadziała Kombo', noz: 'Po zagraniu Noża', schodzi: 'Gdy ktoś z załogi schodzi z pokładu', lecz: 'Gdy się leczysz' };
const HASLO = h => h.startsWith('p:') ? `Pierwsza karta ${RODY[h.slice(2)].d} w turze` : h.startsWith('du:') ? h.split(':').slice(1).map(r => RODY[r].n).join(' i ') + ' w jednej turze' : h.startsWith('r:') ? `Po każdej karcie ${RODY[h.slice(2)].d}` : h.startsWith('co:') ? `Co ${h.slice(3)}. karta w turze` : HASLA[h];
const opisE = (o, ciag) => Object.keys(EFEKTY).filter(k => o[k] !== undefined && o[k] !== 0).map(k => EFEKTY[k][0](o[k], o)).filter(Boolean).join(ciag ? ', ' : '<br>');
/* liczby w zasadach: naP = dotyczy wrogow */
const LICZBY = {
  hp: v => `${zn(v)} życia`, sila: v => `Ciosy ${zn(v)}`, garda: v => `Osłona z kart ${zn(v)}`, ogP: v => `Ogień, który nakładasz, ${zn(v)}`, kwP: v => `Krwawienie, które nakładasz, ${zn(v)}`, paP: v => `Pancerz z kart ${zn(v)}`, zalP: v => `Nowa załoga działa o ${v} mocniej`,
  ogS: () => 'Ogień na wrogach słabnie wolniej', ogA: v => `Płonący wrogowie biją o ${v}% słabiej`, dob0: v => `Na start ${zn(v)} ${Math.abs(v) === 1 ? 'karta' : 'karty'}`, dobT: v => `Co turę ${zn(v)} karta`, zapas: v => `Na następną turę odłożysz o ${v} rumu więcej`, zlP: v => `${zn(v)}% złota z rejsu`, cio: v => `Cięcie zadaje ${v} więcej`, pier: v => `Pierwszy atak w turze zadaje ${v} więcej`, odp: v => `Po każdej walce leczysz ${v}`, tan7: v => `Karty za 7 lub więcej są tańsze o ${v}`, zalM: v => `Na pokładzie mieści się o ${v} osobę więcej`,
  whp: v => `Wrogowie mają o ${v}% więcej życia`, wa: v => `Wrogowie biją o ${v}% mocniej`, wb: v => `Wrogowie zaczynają z ${v} osłony`, wsi: v => `Wrogowie zaczynają z siłą ${v}`, wkl: v => `Wrogowie mają kolce ${v}`, wh: v => `Wrogowie leczą ${v} co turę`, rumK: v => `Pierwsza tura bez rumu`, rek: v => `Ręka mieści o ${v} karty mniej`
};
const opisM = m => [...Object.keys(m).filter(k => LICZBY[k]).map(k => LICZBY[k](m[k])), ...(m.gdy || []).map(([h, e]) => `${HASLO(h)}: ${opisE(e, 1).toLowerCase()}`)].join('. ');

/* zasady klas: c = cecha, mi = mistrzostwo, rosnie od wygranych ta klasa i nie ma konca (co poziom +1 zycia) */
const CECHY = {
  ogn: { m: { ogS: 1, ogA: 15 }, mi: [[2, { gdy: [['start', { og: 3, all: 1 }]] }], [4, { hp: 6 }], [6, { ogP: 1 }], [9, { gdy: [['droga', { og: 6 }]] }], [12, { gdy: [['r:proch', { d: 2 }]] }]] },
  abd: { m: { gdy: [['co:3', { d: 5 }]] }, mi: [[2, { gdy: [['start', { dn: 1 }]] }], [4, { hp: 6 }], [6, { gdy: [['bron', { b: 3 }]] }], [9, { dob0: 1 }], [12, { gdy: [['kombo', { kw: 1 }]] }]] },
  pan: { m: {}, mi: [[2, { gdy: [['start', { pa: 4 }]] }], [4, { hp: 10 }], [6, { garda: 1 }], [9, { gdy: [['tura', { pa: 1 }]] }], [12, { gdy: [['cios', { kl: 1 }]] }]] },
  her: { m: {}, mi: [[2, { gdy: [['zaciag', { b: 3 }]] }], [4, { hp: 6 }], [6, { zalP: 1 }], [9, { gdy: [['start', { maj: 1 }]] }], [12, { zalM: 1 }]] }
};
/* talizmany nosi sie na stale, trzy naraz */
const TALIZMANY = {
  pioro: { n: 'Kapelusz z piórem', i: 'kapelusz', m: { hp: 10 } }, kordelas: { n: 'Kordelas admirała', i: 'ciecie', m: { cio: 2 } }, hak: { n: 'Hak rekina', i: 'hak', m: { pier: 3 } },
  kompas: { n: 'Złoty kompas', i: 'kompas', m: { dob0: 2 } }, kotwica: { n: 'Ciężka kotwica', i: 'kotwica', m: { gdy: [['start', { b: 8 }]] } }, czaszka: { n: 'Perłowa czaszka', i: 'czaszka', m: { gdy: [['start', { en: 1 }]] } },
  papuga: { n: 'Papuga bosmana', i: 'papuga', m: { gdy: [['start', { wy: 1, all: 1 }]] } }, sakwa: { n: 'Sakiewka z piaskiem', i: 'klepsydra', m: { zapas: 2 } }, jez: { n: 'Oswojony jeżowiec', i: 'jezowiec', m: { gdy: [['start', { kl: 2 }]] } },
  ster: { n: 'Ster widmo', i: 'ster', m: { gdy: [['toast', { dr: 1 }]] } }, knot: { n: 'Wieczny knot', i: 'latarnia', m: { ogP: 2 } },
  klinga: { n: 'Ząb rekina', i: 'finta', m: { gdy: [['bron', { kw: 1 }]] } }, beczulka: { n: 'Beczułka na pasku', i: 'beczka', m: { gdy: [['droga', { h: 4 }]] } }, kosc: { n: 'Szósta kość', i: 'kosci', m: { gdy: [['co:4', { dr: 1 }]] } },
  dzwonek: { n: 'Dzwonek bosmana', i: 'dzwon', m: { gdy: [['zaciag', { pa: 3 }]] } }, krew: { n: 'Krwawa perła', i: 'perla', m: { gdy: [['krew', { en: 1 }]] } }
};
/* pamiatki: zdobyte w rejsie, dzialaja do jego konca i sumuja sie */
const PAMIATKI = {
  kufel: { n: 'Kufel bez dna', i: 'toast', m: { gdy: [['tura', { h: 2 }]] } }, proca: { n: 'Suchy proch', i: 'proch', m: { ogP: 2 } }, zadlo: { n: 'Zardzewiała brzytwa', i: 'brzytwa', m: { kwP: 1 } },
  plyta: { n: 'Blacha z kadłuba', i: 'blacha', m: { gdy: [['start', { pa: 8 }]] } }, muszla: { n: 'Szumiąca muszla', i: 'koncha', m: { gdy: [['start', { wyp: '*' }]] } }, lina2: { n: 'Mokra lina', i: 'lina', m: { gdy: [['start', { un: 2 }]] } },
  gwozdz: { n: 'Garść nitów', i: 'nity', m: { gdy: [['karta', { pa: 1 }]] } }, oko2: { n: 'Szklane oko', i: 'oko', m: { gdy: [['start', { na: 1, all: 1 }]] } }, klucz: { n: 'Klucz do ładowni', i: 'skrzynka', m: { dob0: 2 } },
  pazur: { n: 'Pazur krakena', i: 'osmiornik', m: { gdy: [['pada', { en: 1, dr: 1 }]] } }, serce2: { n: 'Serce oceanu', i: 'amulet', m: { hp: 18 } }, stempel: { n: 'Pieczęć admirała', i: 'rapier', m: { tan7: 2 } },
  czapka: { n: 'Czapka majtka', i: 'majtek', m: { gdy: [['start', { maj: 1 }]] } }, kamien: { n: 'Kamień szlifierski', i: 'oselka', m: { sila: 1 } }, bandaz: { n: 'Czysty bandaż', i: 'lekarz', m: { odp: 6 } },
  iskra2: { n: 'Iskrownik', i: 'lont', m: { gdy: [['zero', { d: 5 }]] } }, kogut: { n: 'Blaszany kogut', i: 'kompas', m: { gdy: [['co:5', { en: 2 }]] } }, rum2: { n: 'Rum kapitana Morgana', i: 'rum', m: { zapas: 3 } },
  dukat: { n: 'Przeklęty dukat', i: 'dublon', m: { zlP: 40 } }, tatuaz: { n: 'Tatuaż z kotwicą', i: 'kotwica', m: { garda: 2 } }, worek: { n: 'Worek noży', i: 'wachlarz', m: { gdy: [['tura', { dn: 1 }]] } }, flet: { n: 'Flet zaklinacza', i: 'syrena', m: { gdy: [['droga', { st: 1, all: 1 }]] } }
};
/* klatwy morz: kazda glebina Bezkresu dorzuca jedna, zostaja do konca rejsu */
const KLATWY = {
  gruba: { n: 'Gruba skóra', m: { whp: 20 } }, wscieklosc: { n: 'Wściekłe fale', m: { wa: 12 } }, skorupy: { n: 'Skorupy', m: { wb: 8 } }, sol: { n: 'Sól w oczach', m: { rek: 2 } }, zeby: { n: 'Ostre zęby', m: { wsi: 1 } }, rafa: { n: 'Żywa rafa', m: { wkl: 1 } },
  mgla: { n: 'Mokre karty', m: { dob0: -1 } }, trupi: { n: 'Trupi oddech', m: { wh: 3 } }, suchosc: { n: 'Pusta beczka', m: { rumK: 1 } }, morowe: { n: 'Morowe powietrze', m: { hp: -10 } }
};
/* szlak slawy: nagrody krążą w kółko. g d p bur(sztyn) skrz(ynia) tal(izman) */
const SLAWA = [{ g: 120 }, { skrz: 1 }, { bur: 30 }, { p: 4 }, { skrz: 1 }, { d: 150, g: 80 }, { bur: 45 }, { tal: 1 }, { p: 6 }, { skrz: 2 }];
const slawaDo = l => Math.min(400, 60 + 20 * l);
/* zlecenia: licz mowi, ile dolicza wygrana (lub przegrana) walka; l to liczniki z walki */
const ZLECENIA = {
  rod: { o: (n, r) => `Zagraj ${kart(n)} ${RODY[r].d}`, ile: 18, rod: 1, l: (l, r) => l.rody[r] || 0 }, wygR: { o: (n, r) => `Wygraj ${ile(n, 'walkę', 'walki', 'walk')} talią z 8 kartami ${RODY[r].d}`, ile: 3, rod: 1, win: 1, l: (l, r) => (l.talia[r] || 0) >= 8 ? 1 : 0 },
  ogien: { o: n => `Zadaj ${n} obrażeń ogniem`, ile: 120, l: l => l.og }, krew: { o: n => `Zadaj ${n} obrażeń krwawieniem`, ile: 70, l: l => l.kw }, kombo: { o: n => `Odpal Kombo ${n} razy`, ile: 12, l: l => l.co }, final: { o: n => `Odpal Finał ${n} razy`, ile: 8, l: l => l.fi },
  drogie: { o: n => `Zagraj ${kart(n)} za 6 lub więcej rumu`, ile: 6, l: l => l.drogie }, wyg: { o: n => `Wygraj ${ile(n, 'walkę', 'walki', 'walk')}`, ile: 5, win: 1, l: () => 1 }, mala: { o: n => `Wygraj ${ile(n, 'walkę', 'walki', 'walk')} talią z najwyżej 14 kart`, ile: 3, win: 1, l: l => l.kart <= 14 ? 1 : 0 }, duza: { o: n => `Wygraj ${ile(n, 'walkę', 'walki', 'walk')} talią z co najmniej 22 kart`, ile: 3, win: 1, l: l => l.kart >= 22 ? 1 : 0 }, ciosB: { o: n => `Uderz bronią ${n} razy`, ile: 8, l: l => l.bron }, zalo: { o: n => `Wystaw ${ile(n, 'osobę', 'osoby', 'osób')} do załogi`, ile: 8, l: l => l.zal }
};
const ZLEC_NAG = { bur: 25, sl: 30 };
/* skrzynie z kartami, kupowane na stale; gw = gwarantowana rzadkosc jednej z kart */
const SKRZYNIE = { zwykla: { n: 'Skrzynka marynarza', koszt: [180, 0, 0], ile: 4, gw: 1 }, zlota: { n: 'Kufer admirała', koszt: [0, 0, 14], ile: 5, gw: 2 } };
/* pasat: co tydzien inne dwa rody sa modne. Ich ciosy i oslony sa mocniejsze, wiec warto przebudowac talie */
const PASAT = { d: 2, b: 2 };

const API = { RUM, RODY, RZAD, WARUNKI, EFEKTY, HASLA, HASLO, LICZBY, CECHY, TALIZMANY, PAMIATKI, KLATWY, SLAWA, slawaDo, ZLECENIA, ZLEC_NAG, SKRZYNIE, PASAT, DUET_ILE, DUETY, KAP_ILE, KAPRODY, ZGRANA, opisE, opisM, ile, kart };
if (typeof module !== 'undefined') module.exports = API; else root.DANE = API;
})(typeof window !== 'undefined' ? window : globalThis);

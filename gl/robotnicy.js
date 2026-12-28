/* Mieszkańcy przy pracy: jeden człowiek na budynek, z narzędziem i rekwizytem. Rekwizyt siedzi na nieruchomej kości "prop", więc całość to jedno rysowanie.
   ROB[budynek] = [model, klip albo null, kolor iskier, typ cząsteczki, przerwa min, przerwa max]. Przód postaci to +z, rekwizyt stoi przed nią. */
import { PETLE, KLIPY, TAU } from './kit.js';
import { H } from './budynki.js';
import { M, dwunog } from './postacie.js';
const PI = Math.PI, S = Math.sin, DR = '#b5794a', DRC = '#6d3f22', ST = '#aebccb', ZL = '#ffc238', DX = -.338, DY = .435, DZ = .03;
/* czapki */
const slom = k => B => { B.wytocz([[0, 0], [.4, 0], [.41, .03], [.2, .05], [.17, .17], [.1, .21], [0, .22]], 20).p(0, 1.34, -.02).k(k || '#f0c96a', '#b98a3e').na('glowa'); };
const biala = B => { B.walec(.24, .22, .14, 16).p(0, 1.42, -.02).k('#fff').na('glowa'); B.kula(.27, 14, 9).s(1, .55, 1).p(0, 1.54, -.02).k('#fff', '#e4ddd0').na('glowa'); };
const helm = B => { B.pol(.31, 20, 9, 1.4).r(-.1).p(0, 1.22, 0).k('#8fa1b5').mat(.45).na('glowa'); B.obr(.3, .03, 22, 7).r(PI / 2 - .1).p(0, 1.27, 0).k(ZL).na('glowa'); };
const fartuch = k => B => B.klocek(.34, .44, .05, .03, 1).p(0, .6, .2).k(k).na('tulow');
/* narzędzia w prawej dłoni */
const N = {
  motyka(B) { B.walec(.035, .035, .8, 8).r(PI / 2).p(DX, DY, DZ + .2).k(DR, DRC).na('dlonR'); B.klocek(.24, .22, .06, .01, 1).p(DX, DY - .08, DZ + .58).k(ST).na('dlonR'); },
  wlocznia(B) { B.walec(.035, .035, 1.5, 8).p(DX, DY + .32, DZ + .02).k(DR, DRC).na('dlonR'); B.stozek(.06, .22, 8).p(DX, DY + 1.06, DZ + .02).k('#eef4fb').na('dlonR'); },
  wedka(B) { B.rura([[DX, DY, DZ - .1], [DX, DY + .5, DZ + .7], [DX, DY + .62, DZ + 1.35]], [.05, .04, .03], 6, 6).k('#c98a45', DRC).na('dlonR'); B.rura([[DX, DY + .62, DZ + 1.35], [DX, DY - .9, DZ + 1.45]], .016, 4, 2).k('#fff').na('dlonR'); B.kula(.06, 8, 6).p(DX, DY - .9, DZ + 1.45).k('#ff4a3a').na('dlonR'); },
  kufel(B) { B.walec(.09, .08, .17, 12).p(DX, DY + .03, DZ + .09).k('#d9902e', '#8a5528').na('dlonR'); B.kula(.095, 10, 7).s(1, .5, 1).p(DX, DY + .12, DZ + .09).k('#fff').na('dlonR'); },
  miotla(B) { B.walec(.035, .035, 1, 8).r(.45).p(DX, DY + .1, DZ + .2).k(DR, DRC).na('dlonR'); B.stozek(.14, .3, 10).r(.45).p(DX, DY - .5, DZ - .02).k('#f0c96a', '#b98a3e').na('dlonR'); },
  wycior(B) { B.walec(.035, .035, .95, 8).r(PI / 2).p(DX, DY, DZ + .3).k(DR, DRC).na('dlonR'); B.walec(.07, .07, .16, 10).r(PI / 2).p(DX, DY, DZ + .8).k('#f4e6c8').na('dlonR'); },
  worek(B) { B.kula(.12, 10, 8).s(1, 1.15, 1).p(DX, DY - .03, DZ + .05).k('#e8d2a0', '#b8925a').na('dlonR'); }
};
Object.assign(N, { // młot, topór i szabla większe niż w walce, bo z góry muszą się dać rozpoznać
  mlotR(B) { B.walec(.038, .038, .68, 8).r(PI / 2).p(DX, DY, DZ + .2).k(DR, DRC).na('dlonR'); B.klocek(.2, .36, .2, .03, 1).p(DX, DY, DZ + .52).k('#8b9aa9', '#5c6875').na('dlonR'); },
  toporR(B) { B.walec(.038, .038, .72, 8).r(PI / 2).p(DX, DY, DZ + .2).k(DR, DRC).na('dlonR'); B.klocek(.07, .34, .24, .02, 1).p(DX, DY - .14, DZ + .5).k('#eef4fb', '#9fb0c0').na('dlonR'); },
  szablaR(B) { B.walec(.04, .04, .18, 8).r(PI / 2).p(DX, DY, DZ).k('#4b2c1b').na('dlonR'); B.klocek(.2, .06, .05, .015, 1).p(DX, DY, DZ + .1).k(ZL).na('dlonR'); B.rura([[DX, DY, DZ + .1], [DX, DY + .05, DZ + .45], [DX, DY + .2, DZ + .75]], [.05, .05, .02], 6, 6).k('#eef4fb').na('dlonR'); }
});
/* rekwizyty przed człowiekiem */
const stol = (B, z = .62) => { B.klocek(.78, .07, .44, .02, 1).p(0, .5, z).k(DR, DRC); for (const a of [1, -1]) for (const b of [1, -1]) B.klocek(.07, .5, .07, .015, 1).p(a * .32, .25, z + b * .15).k(DRC); };
const kukla = B => { const z = .78; B.walec(.05, .06, .9, 8).p(0, .45, z).k(DRC); B.walec(.2, .16, .5, 12).p(0, .75, z).k('#f0cf7a', '#b98a3e'); B.kula(.17, 12, 9).p(0, 1.15, z).k('#f0cf7a'); B.klocek(.8, .09, .09, .02, 1).p(0, .85, z).k(DR, DRC); B.obr(.13, .03, 14, 6).p(0, .76, z - .19).k('#e8322a'); };
const P = {
  pien(B) { B.walec(.24, .29, .34, 14).p(0, .17, .72).k('#a8653a', '#5b3a22'); B.walec(.22, .22, .03, 14).p(0, .345, .72).k('#f0cf96'); B.walec(.1, .1, .5, 10).r(0, 0, PI / 2).p(0, .44, .72).k('#c98a45', DRC); for (const [x, y] of [[-.62, .1], [-.62, .3], [-.44, .1]]) B.walec(.1, .1, .5, 10).r(PI / 2).p(x - .1, y, .35).k('#c98a45', '#7a4627'); },
  grzadka(B) { B.klocek(.95, .1, .75, .04, 1).p(0, .05, .8).k('#8a5a34', '#5b3a22'); for (const x of [-.3, 0, .3]) for (const z of [.62, .98]) { B.kula(.11, 9, 7).s(1, .8, 1).p(x, .15, z).k('#6fd04a', '#2f8a3a'); } },
  kowadlo(B) { B.walec(.2, .24, .28, 12).p(0, .14, .72).k('#8a5528', '#4b2c1b'); B.klocek(.5, .14, .24, .03, 1).p(0, .42, .72).k('#5c6875', '#36414d'); B.klocek(.24, .14, .18, .03, 1).p(0, .32, .72).k('#465462'); B.klocek(.3, .05, .07, .01, 1).p(.02, .52, .72).k('#ff8a2a').mat(.5, 0, 1.6); },
  ryby(B) { stol(B); for (const [x, r, k] of [[-.2, .3, '#6fc0f0'], [.08, -.2, '#ff9a5a'], [.28, .4, '#8fd8c8']]) { B.kula(.09, 10, 7).s(.7, .6, 1.8).r(0, r, 0).p(x, .57, .62).k(k); } H.beczka(B, -.6, 0, .35, .75); },
  zloto(B) { H.skrzynia(B, 0, 0, .72, .95, PI); for (const [x, y, z] of [[-.12, .5, .7], [.1, .52, .74], [0, .57, .68], [-.42, .06, .6], [.42, .06, .66], [.36, .06, .5]]) B.kula(.1, 9, 6).s(1, .6, 1).p(x, y, z).k('#ffd84a', '#e09a1a').mat(.4, 0, .25); },
  beczki(B) { H.beczka(B, 0, 0, .72, 1); H.beczka(B, .55, 0, .55, .85); },
  kukla,
  lodka(B) { B.wytocz([[0, 0], [.18, .02], [.3, .16], [.34, .3], [.29, .3], [.2, .12], [0, .08]], 16).s(1.5, 1, .8).p(0, .16, .78).k('#c98a45', '#7a4627'); for (const m of [1, -1]) B.klocek(.08, .2, .5, .02, 1).p(m * .3, .1, .78).k(DRC); },
  wiadro(B) { B.walec(.17, .13, .26, 12).p(0, .13, .6).k(DR, DRC); B.walec(.15, .15, .03, 12).p(0, .25, .6).k('#5cc8ff').mat(.25, 0, .3); B.walec(.17, .13, .26, 12).p(.42, .13, .45).k(DR, DRC); B.walec(.15, .15, .03, 12).p(.42, .25, .45).k('#5cc8ff').mat(.25, 0, .3); },
  skrzynie(B) { H.skrzynia(B, 0, 0, .75, 1, 0); H.skrzynia(B, -.52, 0, .6, .85, .3); H.skrzynia(B, -.05, .42, .75, .75, .2); },
  kolo(B) { B.obr(.3, .055, 20, 7).r(PI / 2).p(0, .42, .72).k(DR, DRC); for (let i = 0; i < 4; i++) B.klocek(.56, .04, .05, .01, 1).r(0, i * PI / 4, 0).p(0, .42, .72).k('#c98a45'); B.walec(.09, .09, .12, 10).p(0, .42, .72).k(ST); B.walec(.16, .2, .36, 12).p(0, .18, .72).k(DRC); },
  tkanina(B) { stol(B); B.klocek(.62, .04, .5, .015, 1).p(0, .56, .64).k('#e8467c', '#a8285a'); B.klocek(.5, .26, .03, .01, 1).p(.02, .4, .87).k('#e8467c', '#a8285a'); B.walec(.07, .07, .34, 10).r(PI / 2).p(-.28, .63, .62).k('#4fc3ff'); },
  pulpit(B) { B.walec(.05, .09, .55, 10).p(0, .27, .6).k(DRC); B.klocek(.5, .05, .34, .015, 1).r(-.35).p(0, .58, .6).k(DR, DRC); for (const m of [1, -1]) B.klocek(.21, .04, .27, .01, 1).r(-.35, 0, m * .12).p(m * .11, .63, .6).k('#fffbe8'); },
  kulaW(B) { B.walec(.3, .26, .42, 14).p(0, .21, .65).k('#7a3fd8', '#3f1a88'); B.obr(.29, .03, 18, 6).r(PI / 2).p(0, .42, .65).k(ZL); B.kula(.19, 16, 12).p(0, .6, .65).k('#b8f0ff', '#8a5aff').mat(.15, 0, .8); },
  armata(B) { for (const m of [1, -1]) B.obr(.15, .05, 14, 6).r(0, PI / 2, 0).p(m * .22, .18, .95).k(DRC); B.klocek(.32, .14, .6, .03, 1).p(0, .24, .95).k(DR, DRC); B.wytocz([[0, -.35], [.15, -.34], [.17, -.1], [.13, .3], [.15, .36], [.09, .37], [.08, .2], [0, .2]], 14).r(-PI / 2 - .1).p(0, .42, .95).k('#4a5866', '#2f3b46'); for (const x of [0, .16, .08]) B.kula(.09, 9, 7).p(-.62 + x, x === .08 ? .22 : .09, .5).k('#36414d'); },
  karmnik(B) { B.klocek(.75, .2, .32, .04, 1).p(0, .12, .8).k(DR, DRC); B.klocek(.62, .05, .22, .02, 1).p(0, .22, .8).k('#ffd86a', '#d9a03a'); },
  wiaderko(B) { B.walec(.15, .12, .24, 12).p(.42, .12, .1).k('#4a9ad8', '#2a5f98'); B.kula(.08, 9, 7).s(.6, 1.5, .6).r(.3).p(.4, .3, .1).k('#ff9a5a'); }
};
const lud = (o, nar, rek, ...dod) => () => [dwunog({ but: '#5b3a22', ...o, bron: nar && !N[nar] ? [nar] : [], dod: B => { for (const f of dod) f(B); if (N[nar]) N[nar](B); if (rek) { const a = B.akt; B.kosc('prop', 0, 0, 0); B.akt = 'prop'; P[rek](B); B.akt = a; } } }), {}];
const straz = lud({ skora: '#eeb48c', koszula: '#c9302b', spodnie: '#26304a', broda: '#6d4427' }, 'wlocznia', null, helm);
Object.assign(M, {
  r_drwal: lud({ skora: '#eeb48c', koszula: '#d8402f', paski: '#7a1f1a', spodnie: '#4a5f86', broda: '#b5521e', wlosy: '#b5521e', wlosyT: 'krotkie' }, 'toporR', 'pien'),
  r_rolnik: lud({ skora: '#c98a5c', koszula: '#fff3d8', spodnie: '#4f86c0', broda: '#e8dcc8' }, 'motyka', 'grzadka', slom()),
  r_kowal: lud({ skora: '#a87048', koszula: '#f4e6c8', spodnie: '#3a3548', broda: '#26202a', wlosy: '#26202a', wlosyT: 'krotkie' }, 'mlotR', 'kowadlo', fartuch('#7a4627')),
  r_ryby: lud({ skora: '#f2bd95', koszula: '#3fae9a', spodnie: '#2f5f86', wlosy: '#a8482a', wlosyT: 'kitka' }, 'mlotR', 'ryby', fartuch('#ffe9a0')),
  r_skarb: lud({ skora: '#f4c4a0', koszula: '#8a4fc0', spodnie: '#3a2a5a', broda: '#d8d0c8', wlosy: '#d8d0c8', wlosyT: 'krotkie' }, null, 'zloto'),
  r_karcz: lud({ skora: '#eeb48c', koszula: '#ffffff', spodnie: '#6d4427', broda: '#c2602a', wlosy: '#c2602a', wlosyT: 'krotkie' }, 'kufel', 'beczki', fartuch('#3f9a5a')),
  r_zolnierz: lud({ skora: '#c98a5c', koszula: '#c9302b', spodnie: '#e8dcc0' }, 'szablaR', 'kukla', helm),
  r_rekrut: lud({ skora: '#f4c4a0', koszula: '#2f7fd0', spodnie: '#e8dcc0', wlosy: '#e0a83e', wlosyT: 'kitka' }, 'szablaR', 'kukla'),
  r_szkutnik: lud({ skora: '#8a5a3c', koszula: '#ffffff', paski: '#3f7fd0', spodnie: '#c27a3a', opaska: '#ffb52e' }, 'mlotR', 'lodka'),
  r_woda: lud({ skora: '#eeb48c', koszula: '#6fc0f0', spodnie: '#c25a78', wlosy: '#6d3a1f', wlosyT: 'dlugie' }, null, 'wiadro'),
  r_magaz: lud({ skora: '#a87048', koszula: '#ff8a2a', spodnie: '#4a3a5a', opaska: '#2f7fd0' }, null, 'skrzynie'),
  r_zwierz: lud({ skora: '#f2bd95', koszula: '#7ab83f', spodnie: '#8a5528', wlosy: '#2c1f1a', wlosyT: 'kitka' }, 'worek', 'karmnik', slom('#f4dc8a')),
  r_mech: lud({ skora: '#eeb48c', koszula: '#4a6a9a', spodnie: '#3a3548', broda: '#8a5a34', wlosy: '#8a5a34', wlosyT: 'krotkie' }, 'mlotR', 'kolo', fartuch('#c98a45')),
  r_krawiec: lud({ skora: '#8a5a3c', koszula: '#ff8fb0', spodnie: '#5a2f7a', wlosy: '#2c1f1a', wlosyT: 'dlugie' }, null, 'tkanina'),
  r_uczony: lud({ skora: '#f4c4a0', koszula: '#2f5fa8', spodnie: '#26304a', broda: '#f4f0e8', wlosy: '#f4f0e8', wlosyT: 'krotkie' }, null, 'pulpit'),
  r_wrozka: lud({ skora: '#a87048', koszula: '#a05ae8', spodnie: '#5a2f9a', opaska: '#ffc238', wlosy: '#2c1f3a', wlosyT: 'dlugie' }, null, 'kulaW'),
  r_kanonier: lud({ skora: '#c98a5c', koszula: '#ffffff', paski: '#d6342f', spodnie: '#26304a', opaska: '#d6342f' }, 'wycior', 'armata'),
  r_straz: straz,
  r_gospodyni: lud({ skora: '#f2bd95', koszula: '#ffb52e', spodnie: '#c23b34', wlosy: '#a8482a', wlosyT: 'kitka' }, 'miotla', null, fartuch('#fff')),
  r_kucharz: lud({ skora: '#8a5a3c', koszula: '#fff', spodnie: '#4a5f86', broda: '#2c1f1a' }, 'kufel', null, biala),
  r_wedkarz: lud({ skora: '#eeb48c', koszula: '#ffd23e', spodnie: '#4a5f86', broda: '#f4f0e8' }, 'wedka', 'wiaderko', slom()),
  w_stary: lud({ wlosy: '#f4f0e8', wlosyT: 'krotkie', skora: '#f4c4a0', koszula: '#5f9a7a', spodnie: '#6d5a4a', broda: '#f4f0e8' }),
  w_pirat: lud({ skora: '#a87048', koszula: '#2f2f3f', paski: '#e8dcc0', spodnie: '#a8322a', opaska: '#ffb52e', broda: '#26202a' }),
  w_panna: lud({ skora: '#f4c4a0', koszula: '#ff8fb0', spodnie: '#4f86c0', wlosy: '#e0a83e', wlosyT: 'dlugie' }, null, null, slom('#fff0c0'))
});
export const ROB = {
  tartak: ['r_drwal', 'mlot', '#e8b878', 0, .3, 1.2], farma: ['r_rolnik', 'mlot', '#7fc84a', 0, .5, 1.6], kuznia: ['r_kowal', 'mlot', '#ffb03a', 1, .1, .7], rybacy: ['r_ryby', 'mlot', '#a8e4ff', 0, .4, 1.4],
  skarbiec: ['r_skarb', 'czar', '#ffd23e', 6, 1.2, 3], tawerna: ['r_karcz', 'radosc', '#fff3c0', 0, 2, 4], koszary: ['r_zolnierz', 'ciecie', '#f0cf7a', 0, .3, 1.2], plac: ['r_rekrut', 'pchniecie', '#f0cf7a', 0, .3, 1],
  stocznia: ['r_szkutnik', 'mlot', '#e8b878', 0, .3, 1.2], studnia: ['r_woda', 'nabiera', '#7fd4ff', 0, .6, 2], magazyn: ['r_magaz', 'nabiera', '#d8c090', 0, .8, 2.2], zwierzyniec: ['r_zwierz', 'rzut', '#ffd86a', 0, .8, 2],
  warsztat: ['r_mech', 'mlot', '#ffe08a', 1, .3, 1.4], krawiec: ['r_krawiec', 'szyje', '#ffd0e0', 0, .1, .5], akademia: ['r_uczony', 'czar', '#8fd0ff', 3, 2, 4.5], wrozka: ['r_wrozka', 'czar', '#c88aff', 3, 1, 3],
  bateria: ['r_kanonier', 'pchniecie', '#c8ccd4', 0, .4, 1.5], straznica: ['r_straz'], twierdza: ['r_straz'], dom1: ['r_gospodyni', 'zamiata', '#d8c8a0', 0, .1, .6], dom3: ['r_gospodyni', 'zamiata', '#d8c8a0', 0, .1, .6]
};
/* nowe ruchy: marsz z ładunkiem w rękach, wędkowanie, noszenie wody, szycie, zamiatanie */
const receP = d => { d('ramieL', [-1.0, 0, .02]); d('ramieR', [-1.0, 0, -.02]); d('przedL', [-.6, 0, -.25]); d('przedR', [-.6, 0, .25]); };
PETLE.niesie = (t, d) => { PETLE.idzie(t, (b, a) => { if (!/^(ramie|przed)/.test(b)) d(b, a); }); receP(d); };
PETLE.lowi = (t, d) => { const o = S(t * 1.4), q = Math.max(0, S(t * .55) - .93) * 9; d('tulow', [.04 + o * .02 - q * .35, 0, 0]); d('glowa', [.12 - q * .3, S(t * .4) * .2, 0]); d('ramieR', [-.55 - q * .9 + o * .03, 0, .1]); d('przedR', [-.35, 0, 0]); d('ramieL', [-.5 - q * .8, 0, -.25]); d('przedL', [-.8, 0, -.3]); };
PETLE.straz = (t, d) => { PETLE.stoi(t, (b, a) => { if (b !== 'ramieR' && b !== 'przedR') d(b, a); }); d('ramieR', [-.35, 0, -.2]); d('przedR', [.35, 0, 0]); };
const kl = (czas, ud, sl) => ({ czas, ud, sl });
KLIPY.nabiera = kl(1.5, .75, { tulow: [[0], [.35, .85, 0, 0], [.55, .85, 0, 0], [.8, -.1, 0, 0], [1]], glowa: [[0], [.35, -.3, 0, 0], [1]], biodra: [[0], [.35, .1, 0, 0, 0, -.06, 0], [1]], ramieL: [[0], [.35, -1.1, 0, 0], [.55, -1.1, 0, 0], [.8, -1.5, 0, 0], [1]], ramieR: [[0], [.35, -1.1, 0, 0], [.55, -1.1, 0, 0], [.8, -1.5, 0, 0], [1]] });
KLIPY.szyje = kl(1.1, .5, { tulow: [[0], [.2, .3, 0, 0], [.8, .3, 0, 0], [1]], glowa: [[0], [.2, .15, 0, 0], [.8, .15, .1, 0], [1]], ramieL: [[0], [.2, -1, 0, -.1], [.8, -1, 0, -.1], [1]], ramieR: [[0], [.2, -1, 0, .1], [.45, -1.7, 0, -.3], [.6, -1, 0, .1], [.8, -1.6, 0, -.3], [1]] });
KLIPY.zamiata = kl(1.1, .45, { tulow: [[0], [.25, .2, -.45, 0], [.7, .2, .45, 0], [1]], glowa: [[0], [.25, .1, .3, 0], [.7, .1, -.3, 0], [1]], ramieR: [[0], [.25, -.6, 0, -.35], [.7, -.9, 0, .35], [1]], ramieL: [[0], [.25, -1, 0, -.3], [.7, -1, 0, .1], [1]] });
/* ładunki, które mieszkańcy noszą po ścieżkach */
export const LADUNKI = [
  B => H.skrzynia(B, 0, 0, 0, .8, 0), B => H.beczka(B, 0, 0, 0, .8),
  B => { B.wytocz([[0, 0], [.2, 0], [.26, .2], [.22, .2], [0, .1]], 14).k('#d9a55f', '#8a5a34'); for (const [x, z, k] of [[-.09, .03, '#ff5a4a'], [.09, .05, '#ffb52e'], [0, -.08, '#7ddf64'], [.01, .1, '#ff5a4a']]) B.kula(.09, 9, 7).p(x, .21, z).k(k); },
  B => { for (const [x, y] of [[-.1, .09], [.1, .09], [0, .25]]) B.walec(.09, .09, .62, 10).r(0, 0, PI / 2).p(0, y, x).k('#c98a45', '#7a4627'); }
];

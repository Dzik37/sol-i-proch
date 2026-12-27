/* Gra z innymi: lista rywali, najazdy na wyspy graczy poza gra i pojedynki kapitanow na zywo.
   Baza: supabase/rywale.sql. Kazdy telefon liczy swoje ruchy (pvp.js); baza pilnuje kolejnosci, lupu, tarcz i pucharow. */
const RYWALE = U => {
const { E, N, $, ik, arkusz, tost, zapisz, ton, D, zamknij, A, karta, stany, postacC, box, fk, obr, esc, TYT, PB } = U;
const C = window.CHMURA || {}, P = window.PVP, s = () => U.s, T = () => Date.now(), czas = x => new Date(x).getTime(), spij = ms => new Promise(r => setTimeout(r, ms));
const wlaczone = () => !!(C.wlaczona && C.id && C.id() && P);
const zajety = () => ['walka', 'bitwa', 'pvp'].includes(U.ekran) || !!$('.tlo:not([data-a])', N);
const ZAS = [['g', 'g', 'złota'], ['d', 'd', 'drewna'], ['jed', 'jed', 'jedzenia'], ['wod', 'wod', 'wody']];
const lupH = l => ZAS.filter(([k]) => l[k] > 0).map(([k, i]) => `${ik(i)}&nbsp;${l[k]}`).join(' &nbsp;') || 'nic';
const ladny = x => typeof x === 'string' ? x.replace(/[<>"'`]/g, z => ({ '<': '‹', '>': '›', '"': '”' }[z] || '’')) : Array.isArray(x) ? x.map(ladny) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [ladny(k), ladny(v)])) : x; // dane od innych graczy nigdy nie staja sie kodem strony
const pyt = async (p, o = { method: 'GET' }) => ladny(await C.zapytaj(p, o));
const twarz = (cel, o) => { if (!cel || !o || !o.kl) return; postacC('t', o).then(c => { cel.width = cel.height = 160; cel.getContext('2d').drawImage(c, 0, 0, 160, 160); }).catch(() => {}); };
const sp = (h, w) => h < 1 ? `${Math.max(1, Math.round(w / 60000))} min` : `${h} h`;

/* ---------- wizytowka w bazie: wyglad, talia, uklad wyspy; co 25 s znak, ze jestem w grze ---------- */
function wizytowka() {
  const q = s(), kar = [...new Set(S.wTalii(q).map(c => c.k).filter(k => !['tok', 'tr', 'wo'].includes((S.KARTY[k].z || [])[0])))];
  return { nick: (q.im || 'Kapitan').slice(0, 24), profil: P.profil(q, C.id(), q.im), baza: { uk: S.uklad(q), th: q.b.twierdza || 1, sty: q.sty || {}, lvl: q.lvl || 1, wer: window.WERSJA, zas: { g: Math.floor(q.g), d: Math.floor(q.d), jed: Math.floor(q.jed || 0), wod: Math.floor(q.wod || 0) }, karty: kar } };
}
let ostP = 0;
async function puls(sila) {
  if (!wlaczone() || document.hidden || !s().kl || !s().im) return; if (!sila && T() - ostP < 20000) return; ostP = T();
  try { await rozlicz(); } catch (e) {}
  try { await C.zapytaj('/rest/v1/gracze?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: C.id(), ...wizytowka(), online_do: new Date(T() + 75000).toISOString(), updated_at: new Date().toISOString() }) }); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!wlaczone()) return; if (document.hidden) C.wyslijWTle(`/rest/v1/gracze?user_id=eq.${C.id()}`, 'PATCH', { online_do: new Date().toISOString() }); else { ostP = 0; puls(1); } });
setInterval(() => puls(), 25000); setTimeout(() => puls(1), 3000);

/* ---------- najazdy na moja wyspe, gdy mnie nie bylo: odejmij lup i pokaz raport ---------- */
async function rozlicz() {
  const ja = C.id(), l = await pyt(`/rest/v1/najazdy?select=id,nick,procent,gw,lup,karta,created_at,v:nagranie->>v&obronca=eq.${ja}&rozliczony=eq.false&order=id`, { method: 'GET' }); if (!l || !l.length) return;
  await C.zapytaj(`/rest/v1/najazdy?id=in.(${l.map(n => n.id).join(',')})&obronca=eq.${ja}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: '{"rozliczony":true}' });
  const q = s(); for (const n of l) for (const [k] of ZAS) q[k] = Math.max(0, (q[k] || 0) - ((n.lup || {})[k] || 0));
  q.rapG = [...(q.rapG || []), ...l.map(n => ({ id: n.v ? n.id : 0, nick: n.nick, pr: n.procent, gw: n.gw, lup: n.lup || {}, karta: n.karta }))].slice(-8); zapisz(); raporty();
}
function raporty() {
  const q = s(); if (!q.rapG || !q.rapG.length || zajety() || U.ekran !== 'wyspa' || $('.tlo', N)) return; const l = q.rapG; q.rapG = []; zapisz(); U.wyspa(false); D.porazka();
  arkusz(`<h2>${l.length > 1 ? 'Najazdy na Twoją wyspę!' : 'Najazd na Twoją wyspę!'}</h2>${l.map(n => `<div class="da"><b>${esc(n.nick)}: ${n.gw ? 'Twierdza padła' : 'wyspa się obroniła'}, zniszczone ${n.pr}%</b>Zabrał: ${lupH(n.lup)}${n.karta && S.KARTY[n.karta] ? `<br>Podpatrzył też Twoją kartę „${S.KARTY[n.karta].n}”. Ty jej nie tracisz.` : ''}${n.id ? `<div class="rz"><button class="btn sz ml" data-a="obejrzyj" data-i="${n.id}">${ik('oko')} Zobacz powtórkę</button></div>` : ''}</div>`).join('')}<p>Wyspa ma teraz 8 godzin tarczy. Postaw więcej dział i murów, a następnym razem odpłyną z niczym.</p><div class="rz"><button class="btn" data-a="zamknij">Na wyspę</button></div>`);
}

/* ---------- dziennik obrony: kto i kiedy najechal wyspe, z powtorka ---------- */
const kiedy = t => { const m = Math.max(1, Math.round((T() - t) / 60000)); return m < 60 ? `${m} min temu` : m < 1440 ? `${Math.round(m / 60)} godz. temu` : `${Math.round(m / 1440)} dni temu`; };
let dzL = [];
async function dziennik() {
  const n = s().napOst, bot = n ? `<div class="dzo"><b><span>Załoga ${n.kto}</span><em>${n.gw ? 'przegrana' : 'obroniona'}</em></b><small>Piraci z archipelagu, zniszczone ${n.pr}%</small><button class="btn ml" data-a="powtorka">${ik('oko')} Powtórka</button></div>` : '';
  const arkD = tr => arkusz(`<h2>Dziennik obrony</h2><div class="dz-l">${tr}</div><div class="rz"><button class="btn" data-a="zamknij">Na wyspę</button></div>`);
  if (!wlaczone()) return arkD(bot || '<p>Nikt jeszcze nie najechał Twojej wyspy.</p>');
  arkD(`<p class="ryw-ld">Przeglądam dziennik…</p>${bot}`); const q = `&obronca=eq.${C.id()}&order=id.desc&limit=20`, pola = 'id,nick,procent,gw,lup,created_at';
  try { dzL = await pyt(`/rest/v1/najazdy?select=${pola},v:nagranie->>v${q}`); } catch (e) { try { dzL = await pyt(`/rest/v1/najazdy?select=${pola}${q}`); } catch (x) { if ($('.ryw-ld', N)) $('.ryw-ld', N).textContent = 'Brak połączenia. Najazdy graczy pokażę, gdy wróci internet.'; return; } }
  if (!$('.ryw-ld', N)) return; dzL = dzL || [];
  arkD(dzL.map(n => `<div class="dzo"><b><span>${esc(n.nick)}</span><em class="${n.gw ? 'zle' : ''}">${n.gw ? 'Twierdza padła' : 'obroniona'}</em></b><small>${kiedy(czas(n.created_at))}, zniszczone ${+n.procent}%</small><small>Zabrał: ${lupH(n.lup || {})}</small>${n.v ? `<button class="btn ml" data-a="obejrzyj" data-i="${n.id}">${ik('oko')} Powtórka</button>` : '<small>Bez nagrania: to stary najazd albo napastnik nie miał jeszcze nowej wersji gry.</small>'}</div>`).join('') + bot || '<p>Nikt jeszcze nie najechał Twojej wyspy.</p>');
}
async function obejrzyj(id) {
  tost('Wczytuję powtórkę…'); let r; try { r = (await pyt(`/rest/v1/najazdy?select=nick,nagranie&id=eq.${+id}`))[0]; } catch (e) { return tost('Nie udało się wczytać powtórki'); }
  if (!r || !r.nagranie || r.nagranie.v != 1) return tost('Ten najazd nie ma nagrania');
  try { await PB.powtorka({ kto: r.nick, nag: r.nagranie }); } catch (e) { U.ekran = 'wyspa'; U.wyspa(); tost('To nagranie jest uszkodzone'); }
}

/* ---------- lista rywali ---------- */
let lista = [];
async function rywale() {
  if (!wlaczone()) return arkusz(`<h2>Rywale</h2><p>Gra z innymi działa na koncie. Zaloguj się w Ustawieniach, a zobaczysz innych kapitanów.</p><div class="rz"><button class="btn" data-a="zamknij">Dobrze</button></div>`);
  arkusz(`<h2>Rywale</h2><p class="ryw-ld">Szukam kapitanów na morzu…</p>`); await puls(1);
  try { lista = await pyt('/rest/v1/gracze?select=user_id,nick,puchary,online_do,tarcza_do,lvl:profil->lvl,kl:profil->kl,pl:profil->pl,wy:profil->wy,tyt:profil->tyt,th:baza->th&order=puchary.desc,updated_at.desc&limit=60') || []; }
  catch (e) { return arkusz(`<h2>Rywale</h2><p>Brak połączenia z morzem. Sprawdź internet i spróbuj jeszcze raz.</p><div class="rz"><button class="btn" data-a="rywale">Jeszcze raz</button></div>`); }
  if (!$('.ryw-ld', N)) return; const ja = C.id(), moj = lista.find(g => g.user_id === ja), inni = lista.filter(g => g.user_id !== ja), t = T();
  arkusz(`<h2>Rywale</h2><div class="ryw-ja">${ik('gw')} Twoje puchary: <b>${moj ? moj.puchary : 0}</b>${moj ? ` · miejsce ${lista.indexOf(moj) + 1}` : ''}</div>
    <p class="ryw-o"><b>W grze</b> możesz wyzwać na pojedynek kapitanów. <b>Poza grą</b> możesz najechać wyspę wojskiem i zabrać do 20% złota, drewna, jedzenia i wody.</p>
    <div class="ryw">${inni.length ? inni.map((g, i) => { const on = czas(g.online_do) > t, tz = czas(g.tarcza_do) - t, h = Math.ceil(tz / 3600000);
      return `<div class="ryw-g ${on ? 'on' : ''}"><canvas data-i="${i}"></canvas><div><b>${esc(g.nick)}</b>${TYT(g.tyt)}<small>Poziom ${g.lvl || 1} · Twierdza ${g.th || 1} · ${ik('gw')}${g.puchary}</small><small class="st">${on ? 'W grze' : tz > 0 ? `Tarcza: ${sp(h, tz)}` : 'Poza grą'}</small></div>${on ? `<button class="btn" data-a="wyzwij" data-i="${g.user_id}">Pojedynek</button>` : `<button class="btn sz" data-a="najedz" data-i="${g.user_id}" ${tz > 0 ? 'disabled' : ''}>Najedź</button>`}</div>`; }).join('') : '<p>Nikogo jeszcze nie ma. Wyślij grę znajomym!</p>'}</div>
    <div class="rz"><button class="btn sz" data-a="rywale">Odśwież</button><button class="btn" data-a="zamknij">Zamknij</button></div>`);
  N.querySelectorAll('.ryw-g canvas').forEach(c => twarz(c, inni[+c.dataset.i]));
}

/* ---------- najazd na wyspe gracza poza gra: wojsko z Koszar, ta sama bitwa co na archipelagu ---------- */
async function najedz(uid) {
  if (!s().b.koszary || !PB.ileA()) { zamknij(); return tost('Najpierw wyszkol wojsko w Koszarach'); }
  let r; try { r = await C.rpc('najazd_start', { cel: uid }); } catch (e) { return tost('Brak połączenia'); }
  if (r !== 'ok') return tost({ online: 'Ten kapitan właśnie gra. Wyzwij go na pojedynek!', tarcza: 'Ta wyspa jest pod tarczą', brak: 'Nie ma takiej wyspy' }[r] || 'Teraz nie da się tam popłynąć');
  let g; try { g = (await pyt(`/rest/v1/gracze?select=nick,baza&user_id=eq.${uid}`))[0]; } catch (e) {}
  if (!g || !g.baza || !g.baza.uk) { C.rpc('najazd_odwolaj', { cel: uid }).catch(() => {}); return tost('Tej wyspy nie da się jeszcze najechać'); }
  PB.atak(-2, { id: uid, nick: g.nick, baza: g.baza });
}
PB.hak.odwolajG = G => { C.rpc('najazd_odwolaj', { cel: G.id }).catch(() => {}); U.wyspa(false); rywale(); };
PB.hak.koniecG = async (G, pr, gw, padli, nag) => {
  U.wyspa(false); arkusz(`<h2>Liczymy łup…</h2>`, { sr: true, twardy: true });
  let r = null; for (let i = 0; i < 3 && !r; i++) { try { r = await C.rpc('najazd_koniec', { cel: G.id, procent: pr, gw, ...nag && { nagranie: nag } }); } catch (e) { if (nag && e.kod === 404) { nag = null; i--; } else await spij(1500); } }
  const pa = Object.entries(padli || {}), polegli = `<div class="da"><b>${pa.length ? 'Polegli' : 'Wszyscy wracają cali!'}</b>${pa.length ? `<div class="kolz">${pa.map(([k, n]) => `<div>${PB.zoln(k)}<em>${n}</em></div>`).join('')}</div>` : ''}</div>`;
  if (!r || r.blad) return arkusz(`<h2>Łup przepadł</h2><p>Najazd trwał za długo albo zerwało się połączenie. Wojsko wróciło z pustymi rękami.</p>${polegli}<div class="rz"><button class="btn" data-a="zamknij">Na wyspę</button></div>`, { sr: true });
  const q = s(), l = r.lup || {}; for (const [k] of ZAS) q[k] = (q[k] || 0) + (l[k] || 0); const xp = Math.round(8 + pr / 5 + (gw ? 10 : 0)), lv = S.dodajXp(q, xp); let k = null; if (r.karta && S.KARTY[r.karta]) k = S.dodajKarte(q, r.karta); zapisz(); gw || pr ? D.zloto() : D.porazka();
  arkusz(`<h2>${gw ? 'Twierdza padła!' : pr >= 30 ? 'Udany najazd!' : pr ? 'Ledwo uszli z życiem' : 'Odwrót!'}</h2><p>Wyspa ${esc(G.nick)}: zniszczone ${pr}%.</p><div class="da"><b>Łup</b>${lupH(l)} &nbsp;+${xp} doświadczenia</div>${k ? `<div class="da"><b>Rzadki łup!</b>Podpatrzyłeś kartę z talii rywala: ${S.KARTY[r.karta].n}. Trafia do Twojej talii.</div>` : ''}${lv ? `<div class="da"><b>Nowy poziom!</b>Kapitan ma poziom ${q.lvl}.</div>` : ''}${polegli}<div class="rz"><button class="btn" data-a="zamknij">Na wyspę</button></div>`, { sr: true });
};

/* ---------- wyzwania: wysylam, czekam, odbieram ---------- */
let czekam = null, PV = null; const odrz = new Set();
async function wyzwij(uid) {
  const g = lista.find(x => x.user_id === uid), nick = g ? g.nick : 'Rywal'; let r;
  try { r = await C.zapytaj('/rest/v1/pojedynki', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ a: C.id(), b: uid }) }); } catch (e) { return tost('Brak połączenia'); }
  const q = czekam = { pid: r[0].id, t: T(), nick };
  arkusz(`<h2>Wyzwanie wysłane</h2><canvas class="ryw-tw"></canvas><p>Czekam, aż <b>${esc(nick)}</b> przyjmie pojedynek…</p><div class="rz"><button class="btn sz" data-a="pvpAnuluj">Anuluj</button></div>`, { sr: true, twardy: true }); twarz($('.ryw-tw', N), g);
  while (czekam === q) { await spij(1500); if (czekam !== q) return; let p; try { p = (await pyt(`/rest/v1/pojedynki?select=stan,st,wer&id=eq.${q.pid}`, { method: 'GET' }))[0]; } catch (e) { continue; } if (czekam !== q) return;
    if (p && p.stan === 'trwa') { czekam = null; return start({ pid: q.pid, ja: 'A', st: p.st, wer: p.wer }); }
    if (!p || p.stan !== 'zapr') { czekam = null; zamknij(); return tost(`${esc(nick)} nie przyjmuje wyzwania`); }
    if (T() - q.t > 60000) { czekam = null; C.rpc('pvp_poddaj', { pid: q.pid }).catch(() => {}); zamknij(); return tost(`${esc(nick)} nie odpowiada`); } }
}
let wyzwT = 0;
async function wyzwania() {
  if (!wlaczone() || document.hidden || PV || czekam || $('#pvpZ', N)) return;
  let l; try { l = await C.zapytaj(`/rest/v1/pojedynki?select=id,a,created_at&b=eq.${C.id()}&stan=eq.zapr&order=id.desc&limit=1`, { method: 'GET' }); } catch (e) { return; }
  const p = l && l[0]; if (!p || odrz.has(p.id) || PV || czekam || $('#pvpZ', N)) return;
  if (zajety()) { if (wyzwT !== p.id) { wyzwT = p.id; tost('Ktoś wyzywa Cię na pojedynek! Skończ, co robisz, a pokażę kto.'); } return; }
  let g; try { g = (await pyt(`/rest/v1/gracze?select=nick,puchary,profil&user_id=eq.${p.a}`, { method: 'GET' }))[0]; } catch (e) { return; } if (!g || zajety() || PV) return;
  ton(520, .12, 'triangle', .08, 780); setTimeout(() => ton(780, .16, 'triangle', .08, 1040), 140);
  arkusz(`<div id="pvpZ"><h2>Pojedynek!</h2><canvas class="ryw-tw"></canvas><p><b>${esc(g.nick)}</b> (poziom ${+g.profil.lvl || 1}, ${ik('gw')}${+g.puchary || 0}) wyzywa Cię na pojedynek kapitanów. Każdy gra swoją talią, a zwycięzca zgarnia puchary.</p><div class="rz"><button class="btn sz" data-a="pvpNie" data-i="${p.id}">Nie teraz</button><button class="btn" data-a="pvpTak" data-i="${p.id}">Do walki!</button></div></div>`, { sr: true, twardy: true });
  twarz($('.ryw-tw', N), g.profil); setTimeout(() => { if ($('#pvpZ', N) && $('[data-i="' + p.id + '"]', N)) { odrz.add(p.id); zamknij(); } }, 100000);
}
setInterval(wyzwania, 4000);
async function przyjmij(pid) {
  zamknij(); let p, g; try { p = (await pyt(`/rest/v1/pojedynki?select=a,stan&id=eq.${pid}`, { method: 'GET' }))[0]; g = p && (await pyt(`/rest/v1/gracze?select=profil&user_id=eq.${p.a}`, { method: 'GET' }))[0]; } catch (e) { return tost('Brak połączenia'); }
  if (!p || p.stan !== 'zapr' || !g || !g.profil || !g.profil.talia) return tost('To wyzwanie już wygasło');
  const st = P.nowy(g.profil, P.profil(s(), C.id(), s().im)); st.n = 1; let r; try { r = await C.rpc('pvp_odpowiedz', { pid, tak: true, st0: st }); } catch (e) { return tost('Brak połączenia'); }
  if (r !== 'ok') return tost('To wyzwanie już wygasło'); start({ pid, ja: 'B', st, wer: 1 });
}

/* ---------- pojedynek: ekran jak w walce z botami, tylko po drugiej stronie stoi prawdziwy gracz ---------- */
const { AN } = U.WK, WK = U.WK, KAP = POZ.w_e, ty = () => P.inny(PV.ja), moja = () => PV.st.kto === PV.ja && !PV.st.wyg, Nick = () => PV.st[ty()].p.nick;
/* „w” dla obslugi reki z ui.js: te same gesty, opisy i rzut karta co w walce z botami */
const facada = () => { const x = () => PV.st[PV.ja]; return { pvp: { zagraj, umiej, bron, koniec: koniecT }, get reka() { return x().reka; }, get stos() { return x().stos; }, get odrz() { return x().odrz; }, get en() { return x().en; }, get zal() { return x().zal; }, get moce() { return x().moce; }, get bron() { return x().bron; }, get um() { return x().um; }, get koniec() { return !!PV.st.wyg; }, M: {}, cel: 0, mull: false, wybor: null, w: [], celuj() {}, zywe: () => [0],
  licz: c => P.licz(PV.st, PV.ja, c), koszt: c => P.koszt(PV.st, PV.ja, c), warunki: c => P.warunki(PV.st, PV.ja, c), mozeUm: () => P.mozeUm(PV.st, PV.ja), mozeBron: () => P.mozeBron(PV.st, PV.ja), silaB: () => x().bron.d + x().p.sila + x().si }; };
function start(d) {
  PV = { ...d, sta: STATY.Licznik(e => e.kto !== d.ja, e => e.kto === d.ja), kol: Promise.resolve(), gra: Promise.resolve(), zm: T(), widz: d.st.n || 0 }; const q = PV, pocz = (d.st.ev || []).filter(e => (e.n || 0) > 1); /* rywal mogl juz zagrac, zanim wczytalem stol */ pocz.forEach(PV.sta.ev);
  zamknij(); U.ekran = 'pvp'; WK.ma(facada()); WK.blok = true; ekran(); petla(); D.wygrana();
  q.gra = (async () => { await wejscie(q); if (PV !== q) return; if (PV.st[PV.ja].mul) await wymiana(q); await zagrane(q, pocz); })(); q.gra.then(() => PV === q && gotowe());
}
function ekran() {
  const o = PV.st[ty()].p, a = POZ.w_f, g = KAP, kl = s().kl;
  E.innerHTML = `<div class="swiat wej pvp" style="background-image:url(img/poklad.jpg)"><div id="wrogi"><div id="w0" class="wr" style="${box(g)}"><div class="post ja2"><canvas class="sp"></canvas><canvas class="at" style="left:${(a[0] - g[0]) / g[2] * 100}%;top:${(a[1] - g[1]) / g[3] * 100}%;width:${a[2] / g[2] * 100}%;height:${a[3] / g[3] * 100}%"></canvas></div></div></div>${U.bohater()}</div>
    <div class="st2" style="left:3cqw">Talia<b id="t1">${PV.st[PV.ja].stos.length}</b></div><div class="st2" style="right:3cqw">Zużyte<b id="t2">0</b></div><div class="wrog" id="hw"></div><div class="pvp-zr" id="zr"></div><div class="pvp-ost" id="os"></div><div class="ja"><div class="zal" id="zl"></div><div id="hg"></div></div><button class="pvp-pd" id="pd">Poddaj się</button>
    <button class="btn ml kon" data-a="koniec" id="kt"></button><button class="umi" data-a="um" id="um" aria-label="${S.UMIEJ[kl].n}">${fk('u_' + kl, 'kw2')}<em>1</em></button><button class="umi gk-br" data-a="bron" id="br" hidden></button><div class="gk-rum" id="en"></div><div class="opis" id="op"></div><div class="reka" id="rk"></div>`;
  if (!AN.scena?.({ el: $('.swiat', E), wody: 1, pvp: 1, kap: s(), rywal: o })) { U.rysuj($('#w0 .sp'), 'e', o); U.rysuj($('#w0 .at'), 'f', o); } $('#pd').addEventListener('click', e => { e.stopPropagation(); D.klik(); poddaj(); });
  AN.start([{ el: $('#w0'), p: KAP, zyje: true, typ: 'kapitan', kap: o }], $('#wg'), ton); hud(); $('#rk').style.visibility = 'hidden';
}
/* kapitanowie staja naprzeciw siebie */
async function wejscie(q) {
  const o = q.st[P.inny(q.ja)].p, ja = s(); AN.wejscie(0, 620); $('#wg').animate([{ transform: 'translate(-46cqw,8cqw) scale(.9)', opacity: 0 }, { transform: 'translate(3cqw,0) scale(1.03,.97)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); [150, 120].forEach((f, i) => ton(f, .4, 'sawtooth', .09, f * .8, i * .2));
  const v = document.createElement('div'); v.className = 'pvp-vs'; v.innerHTML = `<b>${esc(o.nick)}<small>poziom ${+o.lvl || 1}</small>${TYT(o.tyt)}</b><i>kontra</i><b>${esc(ja.im || 'Ty')}<small>poziom ${ja.lvl || 1}</small>${TYT(ja.tyt)}</b>`; E.append(v); await spij(1700); v.classList.add('zn'); setTimeout(() => v.remove(), 260); }
/* wymiana reki startowej: obaj wybieraja od razu; drugi gracz dostaje swoje karty naprawde na poczatku swojej tury */
function wymiana(q) { return new Promise(ok => {
  const st = q.st, x = st[q.ja], pierw = st.kto === q.ja, odd = new Set(), M = document.createElement('div'), tx = () => odd.size ? `Wymień ${WK.ile(odd.size, 'kartę', 'karty', 'kart')} i walcz` : 'Zostawiam i walczę'; M.className = 'mul';
  M.innerHTML = `<div class="mul-b ${pierw ? '' : 'dr'}">${pierw ? `${ik('lodz')} Zaczynasz pierwszy!` : `${ik('czasz')} Zaczyna ${esc(Nick())}! Dostajesz więcej kart i Monetę (+1 rum).`}</div><h2>Ręka startowa</h2><p>Stuknij karty, które chcesz wymienić. Na początek przydają się tanie.</p><div class="mul-k">${x.reka.map((c, j) => `<div class="mul-x" style="--o:${j}">${karta(c, P.licz(st, q.ja, c), c.id > 0 ? `data-id="${c.id}"` : 'disabled', '', 0, [], P.koszt(st, q.ja, c))}<b></b></div>`).join('')}</div><button class="btn mul-ok">${tx()}</button>`; E.append(M);
  const po = ids => { if (!M.isConnected || M.classList.contains('zn')) return; M.classList.add('zn'); setTimeout(() => M.remove(), 260); clearTimeout(zeg); D.karta(); if (PV !== q) return ok(); q.mulI = ids; const teraz = q.st, y = teraz[q.ja]; WK.zna(y.reka.filter(c => !ids.includes(c.id)).map(c => c.id));
    if (teraz.kto === q.ja && y.mul) ruch(z => P.wymien(z, q.ja, ids)); else if (y.mul) P.podmien(y, ids); ok(); }, zeg = setTimeout(() => po([...odd]), 45000);
  M.addEventListener('click', e => { e.stopPropagation(); const k = e.target.closest('[data-id]'); if (k) { const id = +k.dataset.id; odd.has(id) ? odd.delete(id) : odd.add(id); ton(odd.has(id) ? 380 : 520, .05, 'triangle', .05, 460); const m = k.closest('.mul-x'); m.classList.toggle('odrz', odd.has(id)); m.lastElementChild.textContent = odd.has(id) ? 'Wymieniasz' : ''; $('.mul-ok', M).textContent = tx(); } else if (e.target.closest('.mul-ok')) po([...odd]); }); }); }

/* ---------- liczby na ekranie: z biezacego stanu albo z migawki zdarzenia ---------- */
const stanyX = x => stany({ ...x, kl: x.kol }, x.moce);
function hud(m) {
  if (!PV || !$('#hw')) return; const st = PV.st, z = k => m && m[k] ? P.odczyt(m[k], st[k].p, st[k].max) : P.migawka(st[k]), ja = z(PV.ja), on = z(ty());
  const ust = (q, x, h) => { const e = $(q); if (!e.firstChild) e.innerHTML = `<b></b>${WK.pasek(x.hp, x.max)}<div></div>`; $('b', e).textContent = h; $('.hp i', e).style.transform = `scaleX(${x.hp / x.max})`; $('.hp span', e).textContent = `${x.hp} / ${x.max}`; $('.hp', e).classList.toggle('osl', x.b + x.pa > 0); const w = stanyX(x), d = e.children[2]; if (d._h !== w) { d._h = w; d.innerHTML = w; } };
  ust('#hw', on, on.p.nick); ust('#hg', ja, ''); let n = $('#hw .pvp-in'); if (!n) { n = document.createElement('small'); n.className = 'pvp-in'; $('#hw').append(n); } n.innerHTML = `${ik('karty')} ${on.ile} &nbsp; ${ik('rum')} ${on.en}/${on.enMax}${on.bron ? ` &nbsp; ${fk(obr(on.bron.k), 'kw2')} ${on.bron.d}` : ''}`;
  const zal = (x, a) => x.zal.map(([k, v], i) => `<button ${a ? `data-a="zalogant" data-i="${i}"` : 'tabindex="-1"'} aria-label="${S.KARTY[k] ? S.KARTY[k].n : ''}">${fk(obr(k), 'kw2')}<span>${v || '★'}</span></button>`).join(''); $('#zl').innerHTML = zal(ja, 1); $('#zr').innerHTML = zal(on); AN.stan?.({ g: ja, w: [on], zal: ja.zal.map(z => z[0]), zalR: on.zal.map(z => z[0]) });
  const ilu = Math.max(ja.enMax, ja.en); $('#en').innerHTML = `<b>${ja.en}</b>${Array.from({ length: ilu }, (x, i) => `<i class="${i < ja.en ? 'pel' : 'pus2'}">${ik('rum')}</i>`).join('')}`;
  const tu = moja() && !PV.odtw, kt = $('#kt'), odl = Math.min(ja.en, S.RUM.zapas); kt.disabled = !tu; kt.innerHTML = tu ? `Koniec tury${odl ? `<small>odkładasz ${odl}</small>` : ''}` : `Tura rywala<small>${esc(on.p.nick.slice(0, 14))}</small>`;
  const um = $('#um'), mu = tu && P.mozeUm(st, PV.ja); um.classList.toggle('no', !mu); um.classList.toggle('go', mu);
  const B = $('#br'); B.hidden = !ja.bron; if (ja.bron) { const mb = tu && P.mozeBron(st, PV.ja); B.innerHTML = `${fk(obr(ja.bron.k), 'kw2')}<em>${ja.bron.d + ja.p.sila + ja.si}</em><span>${ja.bron.n}</span>`; B.classList.toggle('no', !mb); B.classList.toggle('go', mb); }
  const O = $('#os'), l = PV.ostR; if (l && O._k !== l) { O._k = l; O.innerHTML = `<button aria-label="Ostatnia karta rywala">${fk(obr(l.k), 'kw2')}</button><small>${S.KARTY[l.k].n}</small>`; O.firstChild.onclick = e => { e.stopPropagation(); if (!$('.pvp-pok', E)) pokazK(l, l.sk, 0); }; } }
function reka() { if (!PV || !$('#rk')) return; $('#rk').style.visibility = ''; $('#rk').style.opacity = moja() ? '' : .6; WK.reka(); czekaT(); }
function czekaT() { // napis nad reka w turze rywala
  const o = $('#op'); if (!o || !PV || moja() || PV.st.wyg) { if (o) o.style.pointerEvents = ''; return; } const cicho = T() - PV.zm, mozna = cicho > 95000; if (WK.sel !== -1 && !mozna) return; o.style.pointerEvents = mozna ? 'auto' : ''; const h = mozna ? 'Rywal milczy. <button class="btn ml" id="wk">Wygraj walkowerem</button>' : `${esc(Nick())} myśli…${cicho > 45000 ? ` jeszcze ${Math.ceil((95000 - cicho) / 1000)} s` : ''}`;
  if (o.innerHTML !== h && !(mozna && $('#wk'))) { o.innerHTML = h; if (mozna) $('#wk').addEventListener('click', e => { e.stopPropagation(); walkower(); }); } }
const baner = async (t, kl) => { E.querySelectorAll('.pvp-tb').forEach(x => x.remove()); const b = document.createElement('div'); b.className = 'pvp-tb ' + kl; b.textContent = t; E.append(b); setTimeout(() => b.remove(), 1250); await spij(850); };
/* po odegraniu wszystkiego: moja tura, czekanie albo koniec */
function gotowe() {
  const q = PV; if (!q || q.kon) return; q.odtw = 0; WK.blok = false; if (q.st.wyg) return koniec(); const x = q.st[q.ja];
  if (moja() && x.mul && q.mulI) { const ids = q.mulI; q.mulI = null; ruch(z => P.wymien(z, q.ja, ids)); }
  hud(); reka(); if (moja() && q.baner !== q.st.tura) { q.baner = q.st.tura; ton(660, .1, 'triangle', .07, 880); baner('Twoja tura!', 'moja'); } }

/* ---------- moje ruchy ---------- */
function ruch(f) { // policz i wyslij; zwraca nowe zdarzenia albo null
  const q = PV; if (!q || q.kon || !moja()) return null; const st = q.st, k = st.ev.length; q.sta.reka(st[q.ja].reka); if (!f(st)) return null; const nowe = st.ev.slice(k); nowe.forEach(q.sta.ev);
  st.n = (st.n || 0) + 1; for (const e of nowe) e.n = st.n; if (st.ev.length > 80) st.ev = st.ev.slice(-80); q.widz = st.n; q.zm = T(); wyslij(); return nowe; }
async function odegraj(ev, lot) { const q = PV; WK.blok = true; WK.sel = -1; q.gra = q.gra.then(async () => { if (lot) await lot; if (PV !== q) return; if (moja()) reka(); await zagrane(q, ev); }).catch(() => {}); await q.gra; if (PV === q) gotowe(); }
async function zagraj(i, P0) {
  const q = PV; if (!q || WK.blok) return; const c = q.st[q.ja].reka[i]; if (!c) return; if (!moja()) { WK.wybierz(-1); czekaT(); D.blad(); return tost('Teraz tura rywala'); }
  if (P.koszt(q.st, q.ja, c) > q.st[q.ja].en) { tost('Brakuje rumu'); D.blad(); return WK.wybierz(-1); }
  const el = $(`.reka .kar[data-i="${i}"]`), ev = ruch(z => P.graj(z, q.ja, i)); if (!ev) { D.blad(); return WK.wybierz(-1); } D.karta(); await odegraj(ev, WK.rzutK(el, c, P0)); }
async function umiej() { const q = PV; if (!q || WK.blok) return; if (WK.sel !== 'um') return WK.wybierz('um'); const ev = ruch(z => P.umiej(z, q.ja)); if (!ev) { D.blad(); if (!moja()) tost('Teraz tura rywala'); return WK.wybierz(-1); } $('#um').animate([{ transform: 'none' }, { transform: 'scale(1.35) rotate(-8deg)' }, { transform: 'none' }], 380); D.karta(); await odegraj(ev); }
async function bron() { const q = PV; if (!q || WK.blok || !q.st[q.ja].bron) return; if (WK.sel !== 'br') return WK.wybierz('br'); const ev = ruch(z => P.tnij(z, q.ja)); if (!ev) { D.blad(); if (!moja()) tost('Teraz tura rywala'); return WK.wybierz(-1); } D.karta(); await odegraj(ev); }
async function koniecT() { const q = PV; if (!q || WK.blok || !moja()) return; const ev = ruch(z => P.koniec(z, q.ja)); if (ev) await odegraj(ev); }
function wyslij() {
  const q = PV, kopia = JSON.parse(JSON.stringify(q.st));
  q.kol = q.kol.then(async () => { for (let p = 0; p < 5; p++) { try { const r = await C.rpc('pvp_ruch', { pid: q.pid, w0: q.wer, st1: kopia }); if (r === 'ok') { q.wer++; return; } if (r === 'wer') { const x = (await pyt(`/rest/v1/pojedynki?select=wer&id=eq.${q.pid}`, { method: 'GET' }))[0]; if (x) q.wer = x.wer; continue; } return; } catch (e) { await spij(1200 * (p + 1)); } } if (PV === q) tost('Słabe połączenie z rywalem'); });
}
async function petla() { // co chwile pytam tylko o numer ruchu; caly stan pobieram, gdy rywal cos zrobil
  const q = PV; let ost = q.wer; while (PV === q && !q.kon) {
    await spij(moja() ? 2500 : 1000); if (PV !== q || q.kon) return; if (document.hidden) continue; if (moja() && T() - q.zm > 60000 && q.ponag !== q.st.tura) { q.ponag = q.st.tura; tost('Pospiesz się! Zostało 30 sekund'); }
    let p; try { p = (await pyt(`/rest/v1/pojedynki?select=stan,wer,wygral&id=eq.${q.pid}`, { method: 'GET' }))[0]; if (p && p.wer !== ost && !(moja() && p.stan === 'trwa')) { const w = p.wer, r = (await pyt(`/rest/v1/pojedynki?select=st,wer&id=eq.${q.pid}`))[0]; if (r) { p.st = r.st; p.wer = r.wer; ost = w; } } } catch (e) { continue; } if (PV !== q || !p) continue;
    if (p.st && (p.st.n || 0) > (q.st.n || 0)) { const nowe = (p.st.ev || []).filter(e => e.n > q.widz), mul = !!q.mulI && p.st.kto !== q.ja; nowe.forEach(q.sta.ev); q.st = p.st; q.wer = p.wer; q.widz = p.st.n; q.zm = T(); q.odtw = 1; WK.blok = true; WK.sel = -1; WK.podgZ();
      if (mul && q.st[q.ja].mul) P.podmien(q.st[q.ja], q.mulI); // moja wymiana zapisze sie w bazie dopiero w mojej turze
      q.gra = q.gra.then(() => zagrane(q, nowe)).catch(() => {}); const g = q.gra; g.then(() => { if (PV === q && q.gra === g) gotowe(); }); }
    else if (!moja()) czekaT();
    if (p.stan === 'koniec' || p.stan === 'odrz') return koniec(p);
  }
}
function walkower() { const q = PV; if (!q || q.st.wyg) return; const st = q.st; st.wyg = q.ja; st.n = (st.n || 0) + 1; st.ev.push({ t: 'walkower', n: st.n }); q.widz = st.n; wyslij(); koniec(); }
function poddaj() { if (!PV || PV.st.wyg || PV.kon) return; const b = $('#pd'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Na pewno?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Poddaj się'; } }, 2500); return; } const q = PV; C.rpc('pvp_poddaj', { pid: q.pid }).catch(() => {}); q.pod = 1; q.st.wyg = P.inny(q.ja); koniec({ wygral: 'x' }); }
/* koniec: najpierw widac do konca ostatnia karte i cios, potem ekran wyniku na tym samym pokladzie */
async function koniec(p) {
  const q = PV; if (!q || q.kon) return; q.kon = 1; await q.gra.catch(() => {}); await Promise.race([q.kol.catch(() => {}), spij(6000)]); if (PV !== q) return; WK.blok = true;
  const wyg = q.st.wyg ? q.st.wyg === q.ja : !!(p && p.wygral === C.id()), o = q.st[P.inny(q.ja)].p, s0 = s(), n = esc(o.nick), wo = q.st.ev.some(e => e.t === 'walkower'), padl = q.st[wyg ? P.inny(q.ja) : q.ja].hp <= 0;
  let zl = 0; s0.pvpW = s0.pvpW || []; if (wyg && !s0.pvpW.includes(q.pid)) { zl = 40 + 8 * Math.min(30, +o.lvl || 1); s0.g += zl; s0.pvpW = [...s0.pvpW, q.pid].slice(-30); S.dodajXp(s0, 15); zapisz(); }
  STATY.wyslij(STATY.wiersz(q.sta, { tryb: 'pvp', kl: s0.kl, lvl: s0.lvl, wr: [o.kl], wrl: +o.lvl || 1, wyn: wyg ? 'wygrana' : 'przegrana', jak: q.pod || !padl ? 'poddanie' : '', tur: q.st[q.ja].tury, talia: q.st[q.ja].p.talia.map(c => STATY.klucz(c.k, c.u)).slice(0, 60) }));
  wyg ? D.wygrana() : D.porazka(); if (!q.pod) await spij(padl ? 700 : 200); if (PV !== q) return; const l = padl && q.ost; WK.blok = false; // blokada zatrzymalaby tez przyciski ekranu wyniku
  arkusz(`<div class="pvp-kon ${wyg ? 'wyg' : ''}"><h2>${wyg ? 'Zwycięstwo!' : 'Porażka'}</h2><p>${wyg ? wo ? `${n} nie wrócił do walki.` : padl ? `${n} pada na deski!` : `${n} się poddaje.` : q.pod ? 'Opuszczasz banderę.' : wo ? 'Zabrakło czasu na ruch.' : padl ? `${n} był tym razem lepszy.` : `Wygrywa ${n}.`} Puchary: ${wyg ? '+30' : '−10'}.</p>
    ${l ? `<div class="pvp-osk">${l.k ? karta({ k: l.k, u: l.u }, l.o, 'disabled') : ''}<div><small>${l.kto === q.ja ? 'Twój ostatni ruch' : 'Ostatni ruch rywala'}</small><b>${l.n}</b>${l.sk && l.sk.length ? `<ul>${l.sk.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}</div></div>` : ''}${zl ? `<div class="da"><b>Nagroda</b>${ik('g')} ${zl} złota, +15 doświadczenia</div>` : ''}<div class="rz"><button class="btn sz" data-a="pvpRyw">Rywale</button><button class="btn" data-a="pvpWyj">Na wyspę</button></div></div>`, { sr: true, twardy: true });
}
function wyjdz() { PV = null; U.bezW(); zamknij(); U.ekran = 'wyspa'; U.wyspa(); }

/* ---------- co sie stalo: animacje z walki z botami, a karta rywala na srodku tak dlugo, zeby dalo sie ja przeczytac ---------- */
const KOL = { og: '#ffb05a', kw: '#ff8a9a', na: '#ffd84f', un: '#bff0e0', si: '#ffd84f', ogl: '#ffd84f' }, NAZ = { kw: 'Krwawienie', na: 'Namiar', un: 'Unik', og: 'Ogień', st: 'Strach', wy: 'Wyłom', si: 'Siła', kol: 'Kolce', ogl: 'Ogłuszenie' };
/* ruch rywala dostaje animacje podobnego ciosu, widziana od przodu */
const RUCHY = Object.fromEntries(Object.entries({ ogien: 'zapalki ognharpun wiecznyog prochownia iskra oddech zar ognrum smokdzialo wulkan latarnia krzesiwo feniks smola', dzialo: 'bomba salwa kule kartacz burta kanonier mozdzierz rakieta proch lont kolos', strzal: 'pistolet kusza lowca', harpunuje: 'rycerz harpun trojzab', lancuch: 'hak lina siec', kotwica: 'kotwica', banany: 'kufelz korek bojka kokosy beczka', piora: 'papuga', taranuje: 'kastet taran piesc zolwik', skok: 'szarza topor mlotek', fala: 'wir nawala posejdon tratwa mroz', burza: 'dyrygent sztorm smoczy', kosc: 'kosci bumerang', czaszka: 'krolprz chor dlugkrwi czaszka klatwa kukielka davy', przenika: 'widmowe cien', kamienie: 'kometa katapulta kra', gryzie: 'nietoperz paszcze lewiatan pijawka', macki: 'krolkrak', kolce: 'szpilka tysiacran deszczkol nozyk tysiac kolczatka', monety: 'asrekaw siedmiu rabunek zlotyrog' }).flatMap(([a, l]) => l.split(' ').map(k => [k, a])));
const lic = (kto, t, kol, ma = 1) => { const sw = $('.swiat'); if (!sw) return; const p = kto === PV.ja ? POZ.gracz : KAP, e = document.createElement('div'); e.className = 'num' + (ma ? ' ma' : ''); e.textContent = t; e.style.cssText = `left:${Math.max(20, Math.min(78, (p[0] + p[2] / 2) * 100 + Math.random() * 12 - 6))}%;top:${(p[1] + p[3] * .3) * 100}%;color:${kol}`; sw.append(e); setTimeout(() => e.remove(), 1150); };
const obrN = v => v === 1 ? 'obrażenie' : v % 10 > 1 && v % 10 < 5 && (v % 100 < 12 || v % 100 > 14) ? 'obrażenia' : 'obrażeń';
/* co zrobil ten ruch: zdarzenia az do nastepnego ruchu, po ludzku */
function skutki(ev, i) {
  const r = [], b = {}, kto = ev[i].kto, ciebie = kto !== PV.ja, d = (k, v = 1) => { b[k] = (b[k] || 0) + v; };
  for (let j = i + 1; j < ev.length && !['karta', 'umie', 'ciosB', 'tura', 'zaloga'].includes(ev[j].t); j++) { const e = ev[j], wr = e.kto !== kto; if (e.t === 'cios') e.v ? d(wr ? 'cios' : 'sam', e.v) : e.blok && wr && d('blok'); else if (e.t === 'unik') d('unik'); else if (e.t === 'oslona') d('oslona', e.v); else if (e.t === 'lecz' && e.v) d('lecz', e.v); else if (e.t === 'stan') d((wr ? 'W' : 'J') + e.s, e.v); else if (e.t === 'zaciag') d('zal'); else if (e.t === 'energia') d('rum', e.v); else if (e.t === 'pada') d(wr ? 'pada' : 'padaS'); }
  if (b.cios) r.push(`<b class="zle">${ciebie ? 'Zadaje Ci' : 'Zadajesz'} ${b.cios} ${obrN(b.cios)}</b>`); if (b.blok) r.push(`${ciebie ? 'Twoja osłona' : 'Osłona rywala'} zatrzymuje ${b.blok > 1 ? 'ciosy' : 'cios'}`); if (b.unik) r.push(ciebie ? 'Unikasz ciosu' : 'Rywal unika ciosu'); if (b.sam) r.push(`${ciebie ? 'Sam traci' : 'Tracisz'} ${b.sam} życia`);
  for (const k in NAZ) { if (b['W' + k]) r.push(`${NAZ[k]} ${b['W' + k]} ${ciebie ? 'na Tobie' : 'na rywalu'}`); if (b['J' + k]) r.push(`${NAZ[k]} ${b['J' + k]} ${ciebie ? 'dla rywala' : 'dla Ciebie'}`); }
  if (b.oslona) r.push(`Osłona +${b.oslona}`); if (b.lecz) r.push(`Leczenie +${b.lecz}`); if (b.zal) r.push('Nowy członek załogi'); if (b.rum) r.push(`Rum +${b.rum}`); if (b.pada) r.push('<b class="zle">To był ostatni cios!</b>'); return r; }
/* karta rywala: leci od niego na srodek, czeka na przeczytanie (stukniecie skraca), odlatuje w cel */
async function pokazK(l, sk, ile) {
  const K = l.k && S.KARTY[l.k], w = K ? WK.slowa({ k: l.k, u: l.u }, 3) : [], x = document.createElement('div'); x.className = 'pvp-pok'; x.innerHTML = `${K ? karta({ k: l.k, u: l.u }, l.o, 'tabindex="-1"') : fk(l.i, 'kw2')}<div><small>${l.kto === PV.ja ? 'Zagrywasz' : `${esc(Nick())} ${K ? 'zagrywa' : 'używa'}`}</small><b>${l.n}</b>${K && l.o ? `<p>${WK.tekst(l.o)}</p>` : l.op ? `<p>${l.op}</p>` : ''}${sk.length ? `<ul class="sk">${sk.map(q => `<li>${q}</li>`).join('')}</ul>` : ''}${w.length ? `<small>${l.kto === PV.ja ? 'Zasady karty' : 'Zasady karty, czytane oczami rywala'}</small><ul>${w.map(q => `<li>${q}</li>`).join('')}</ul>` : ''}<i>Stuknij, aby pominąć</i></div>`; E.append(x);
  x.animate(WK.SPOKOJ ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translate(24cqw,-16cqw) rotate(16deg) scale(.25)', opacity: 0 }, { transform: 'translate(0,1cqw) scale(1.04)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); ton(300, .08, 'triangle', .07, 460);
  const t = ile === 0 ? 9000 : Math.min(4600, 2500 + 22 * (sk.join('').replace(/<[^>]*>/g, '').length + w.join('').length * .4)) * (ile || 1); await new Promise(ok => { const z = setTimeout(ok, t); x.addEventListener('click', e => { e.stopPropagation(); clearTimeout(z); ok(); }); });
  await x.animate(WK.SPOKOJ ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'translate(-14cqw,34cqw) scale(.2) rotate(-14deg)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); x.remove(); }
async function zagrane(q, ev) {
  let kart = null, raz = 0, zostalo = ev.filter(e => e.t === 'karta' && e.kto !== q.ja).length;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i]; if (PV !== q || !$('#wrogi')) return; const moj = e.kto === q.ja, H = () => hud(e.m), L = (t, kol, ma) => lic(e.kto, t, kol, ma), str = moj ? 'g' : 'e';
    if (e.t === 'tura') { if (!moj) { await baner('Tura rywala', 'on'); } kart = null; continue; }
    if (e.t === 'karta' && S.KARTY[e.k]) { kart = WK.anm(e.k); raz = 0; const sk = skutki(ev, i); q.ost = { kto: e.kto, k: e.k, u: e.u, o: e.o, n: S.KARTY[e.k].n, sk }; if (moj) { H(); if (AN.ma(kart)) await AN.karta(kart); } else { q.ostR = q.ost; await pokazK(q.ost, sk, zostalo-- > 3 ? .6 : 1); if (PV !== q || !$('#wrogi')) return; H(); if (!e.atak) await AN.moc(); } }
    if (e.t === 'umie') { const Q = S.UMIEJ[e.k], sk = skutki(ev, i); kart = e.k === 'pan' ? 'odwet' : e.k === 'ogn' ? 'iskra' : null; raz = 0; q.ost = { kto: e.kto, i: Q.i, n: Q.n, op: Q.o(q.st[e.kto].p.umV), sk }; if (moj) { H(); L(Q.n + '!', '#ffd84f'); if (e.k === 'ogn') await AN.karta('iskra'); if (e.k === 'her') await AN.karta('naprzod'); } else { await pokazK(q.ost, sk, .8); if (PV !== q || !$('#wrogi')) return; H(); await AN.moc(); } }
    if (e.t === 'ciosB') { kart = 'ciecie'; raz = 0; const n = (S.KARTY[e.k] || {}).n || 'Broń'; q.ost = { kto: e.kto, k: S.KARTY[e.k] ? e.k : null, u: 0, n, sk: skutki(ev, i) }; H(); if (!moj) { lic(e.kto, n + '!', '#ffd84f'); await spij(650); } }
    if (e.t === 'wymiana') { if (!moj) { tost(e.v ? `${esc(Nick())} wymienia ${WK.ile(e.v, 'kartę', 'karty', 'kart')}` : `${esc(Nick())} zostawia swoje karty`); await spij(900); } H(); }
    if (e.t === 'slowo' && WK.WARUNKI[e.q]) { L(WK.WARUNKI[e.q].n + '!', '#ffd84f'); ton(760, .16, 'triangle', .1, 1140); await spij(moj ? 230 : 420); }
    if (e.t === 'cios') {
      const bije = !e.rodz; if (e.zal) moj ? await AN.wrog('banany', e.j) : await AN.zaloga(e.zal); else if (bije && kart) moj ? await AN.wrog(RUCHY[kart] || 'szabla', raz++) : await AN.cios(kart, raz++); if (PV !== q || !$('#wrogi')) return; H();
      if (!e.blok && e.v >= 6 && bije && !WK.SPOKOJ) { $(moj ? '#wg' : '#w0').animate([{ filter: 'brightness(2.4) saturate(.2)' }, { filter: 'none' }], { duration: 150 }); await spij(Math.min(95, 25 + e.v * 4)); }
      if (e.blok) { L('Blok', '#bfe0ff'); D.blad(); AN.blok?.(str); } else if (e.v) { L(e.v, { og: '#ffb05a', kw: '#ff6a80', kol: '#d9b8ff', kr: '#ff8a7a' }[e.rodz] || '#fff', 0); D.cios(e.v, e.rodz); AN.traf(str, { kw: 'kr', kol: 'kl' }[e.rodz] || e.rodz, e.v); if (e.v >= 12) AN.wstrzas(.9); if (moj) try { navigator.vibrate && navigator.vibrate(25); } catch (x) {} }
      if (e.rodz && !e.zal && e.rodz !== 'kr') q.ost = { kto: P.inny(e.kto), n: { og: 'Ogień', kw: 'Krwawienie', kol: 'Kolce' }[e.rodz] || 'Cios', sk: [`<b class="zle">${moj ? 'Zadaje Ci' : 'Zadajesz'} ${e.v} ${obrN(e.v)}</b>`] };
      await spij(e.rodz ? 420 : 170); }
    if (e.t === 'unik') { L('Unik!', '#bff0e0'); H(); AN.unik?.(moj ? 'g' : 'e'); $(moj ? '#wg' : '#w0')?.animate([{ transform: 'none' }, { transform: `translateX(${moj ? -6 : 6}cqw) rotate(${moj ? -8 : 8}deg)` }, { transform: 'none' }], 320); ton(620, .14, 'triangle', .08, 1100); await spij(320); }
    if (e.t === 'oslona') { H(); L('+' + e.v, e.q === 'pa' ? '#d5dbe6' : '#9fd4ff'); ton(420, .12, 'triangle', .08, 640); await spij(220); }
    if (e.t === 'lecz' && e.v) { H(); L('+' + e.v, '#8dff9c'); await spij(220); }
    if (e.t === 'stan' && NAZ[e.s]) { H(); L(`${NAZ[e.s]} ${e.v}`, KOL[e.s] || '#e2b8ff'); await spij(260); }
    if (e.t === 'energia') { H(); L(`+${e.v} rumu${e.potem ? ' na potem' : ''}`, '#ffd84f'); ton(500, .15, 'triangle', .1, 900); await spij(200); }
    if (e.t === 'wzrost') { H(); L('Więcej rumu co turę!', '#ffd84f'); await spij(240); }
    if (e.t === 'zaciag' && S.KARTY[e.k]) { H(); $(moj ? '#zl' : '#zr').lastElementChild?.animate([{ transform: 'translateY(16cqw) scale(.3)' }, { transform: 'translateY(-2cqw) scale(1.2)' }, { transform: 'none' }], 380); ton(440, .16, 'triangle', .1, 880); await spij(280); }
    if (e.t === 'zaloga') { kart = null; H(); $(moj ? '#zl' : '#zr').children[e.j]?.animate([{ transform: 'none' }, { transform: 'translateY(-3cqw) scale(1.2)' }, { transform: 'none' }], 300); if (S.KARTY[e.k]) q.ost = { kto: e.kto, k: e.k, u: 0, n: S.KARTY[e.k].n, sk: skutki(ev, i) }; await spij(160); }
    if (e.t === 'schodzi') { H(); if (S.KARTY[e.k]) L(`${S.KARTY[e.k].n} schodzi`, '#e2b8ff'); await spij(180); }
    if (e.t === 'bron') { H(); if (moj) $('#br')?.animate([{ transform: 'translateY(14cqw) scale(.3)' }, { transform: 'scale(1.25) rotate(-10deg)' }, { transform: 'none' }], 420); ton(1200, .2, 'triangle', .1, 1700); await spij(260); }
    if (e.t === 'peka') { H(); L('Broń pękła', '#ffd84f'); ton(900, .18, 'square', .06, 200); }
    if (e.t === 'moc' && S.KARTY[e.k]) { H(); L(S.KARTY[e.k].n, '#ffd84f'); await spij(260); }
    if (e.t === 'kradnie') { H(); L('Moje!', '#ffd84f'); await spij(260); }
    if (e.t === 'rozkaz') { H(); L('Następny atak ×2', '#ffd84f'); await spij(200); }
    if (e.t === 'czysto') { H(); L('Oczyszczenie', '#8dff9c'); await spij(160); }
    if (e.t === 'ogluszony') { H(); L('Ogłuszony! Traci turę', '#ffd84f'); if (!moj) await AN.ogluszony(); await spij(700); }
    if (e.t === 'pada') { H(); if (moj) { AN.przegrana?.(); const g = $('#wg'); g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(4cqw) rotate(-14deg) scale(.8)', opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }); AN.wstrzas(1.6); await spij(750); } else { await AN.pada(0); await spij(350); } }
  }
}

Object.assign(A, {
  dziennik, obejrzyj: e => obejrzyj(e.dataset.i), rywale, najedz: e => najedz(e.dataset.i), wyzwij: e => wyzwij(e.dataset.i),
  pvpAnuluj: () => { const q = czekam; czekam = null; if (q) C.rpc('pvp_poddaj', { pid: q.pid }).catch(() => {}); zamknij(); },
  pvpNie: e => { const id = +e.dataset.i; odrz.add(id); zamknij(); C.rpc('pvp_odpowiedz', { pid: id, tak: false, st0: null }).catch(() => {}); },
  pvpTak: e => przyjmij(+e.dataset.i), pvpWyj: wyjdz, pvpRyw: () => { wyjdz(); rywale(); }
});
setInterval(() => { if (!PV) raporty(); }, 5000);
return { rywale, puls, get PV() { return PV; } };
};

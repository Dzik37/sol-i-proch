/* Gra z innymi: lista rywali, najazdy na wyspy graczy poza gra i pojedynki kapitanow na zywo.
   Baza: supabase/rywale.sql. Kazdy telefon liczy swoje ruchy (pvp.js); baza pilnuje kolejnosci, lupu, tarcz i pucharow. */
const RYWALE = U => {
const { E, N, $, ik, arkusz, tost, zapisz, ton, D, zamknij, A, karta, stany, postacC, box, fk, obr, esc, PB } = U;
const C = window.CHMURA || {}, P = window.PVP, s = () => U.s, T = () => Date.now(), czas = x => new Date(x).getTime(), spij = ms => new Promise(r => setTimeout(r, ms));
const wlaczone = () => !!(C.wlaczona && C.id && C.id() && P);
const zajety = () => ['walka', 'bitwa', 'pvp'].includes(U.ekran) || !!$('.tlo:not([data-a])', N);
const ZAS = [['g', 'g', 'złota'], ['d', 'd', 'drewna'], ['jed', 'jed', 'jedzenia'], ['wod', 'wod', 'wody']];
const lupH = l => ZAS.filter(([k]) => l[k] > 0).map(([k, i]) => `${ik(i)}&nbsp;${l[k]}`).join(' &nbsp;') || 'nic';
const twarz = (cel, o) => { if (!cel || !o || !o.kl) return; postacC('p', o).then(c => { const b = c.width * .46; cel.width = cel.height = 160; cel.getContext('2d').drawImage(c, c.width * .5 - b / 2, c.height * .1, b, b, 0, 0, 160, 160); }).catch(() => {}); };
const sp = (h, w) => h < 1 ? `${Math.max(1, Math.round(w / 60000))} min` : `${h} h`;

/* ---------- wizytowka w bazie: wyglad, talia, uklad wyspy; co 25 s znak, ze jestem w grze ---------- */
function wizytowka() {
  const q = s(), kar = [...new Set(S.wTalii(q).map(c => c.k).filter(k => !['tok', 'tr', 'wo'].includes((S.KARTY[k].z || [])[0])))];
  return { nick: (q.im || 'Kapitan').slice(0, 24), profil: P.profil(q, C.id(), q.im), baza: { uk: S.uklad(q), th: q.b.twierdza || 1, sty: q.sty || {}, lvl: q.lvl || 1, zas: { g: Math.floor(q.g), d: Math.floor(q.d), jed: Math.floor(q.jed || 0), wod: Math.floor(q.wod || 0) }, karty: kar } };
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
  const ja = C.id(), l = await C.zapytaj(`/rest/v1/najazdy?select=id,nick,procent,gw,lup,karta,created_at&obronca=eq.${ja}&rozliczony=eq.false&order=id`, { method: 'GET' }); if (!l || !l.length) return;
  await C.zapytaj(`/rest/v1/najazdy?id=in.(${l.map(n => n.id).join(',')})&obronca=eq.${ja}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: '{"rozliczony":true}' });
  const q = s(); for (const n of l) for (const [k] of ZAS) q[k] = Math.max(0, (q[k] || 0) - ((n.lup || {})[k] || 0));
  q.rapG = [...(q.rapG || []), ...l.map(n => ({ nick: n.nick, pr: n.procent, gw: n.gw, lup: n.lup || {}, karta: n.karta }))].slice(-8); zapisz(); raporty();
}
function raporty() {
  const q = s(); if (!q.rapG || !q.rapG.length || zajety() || U.ekran !== 'wyspa' || $('.tlo', N)) return; const l = q.rapG; q.rapG = []; zapisz(); U.wyspa(false); D.porazka();
  arkusz(`<h2>${l.length > 1 ? 'Najazdy na Twoją wyspę!' : 'Najazd na Twoją wyspę!'}</h2>${l.map(n => `<div class="da"><b>${esc(n.nick)}: ${n.gw ? 'Twierdza padła' : 'wyspa się obroniła'}, zniszczone ${n.pr}%</b>Zabrał: ${lupH(n.lup)}${n.karta && S.KARTY[n.karta] ? `<br>Podpatrzył też Twoją kartę „${S.KARTY[n.karta].n}”. Ty jej nie tracisz.` : ''}</div>`).join('')}<p>Wyspa ma teraz 8 godzin tarczy. Postaw więcej dział i murów, a następnym razem odpłyną z niczym.</p><div class="rz"><button class="btn" data-a="zamknij">Na wyspę</button></div>`);
}

/* ---------- lista rywali ---------- */
let lista = [];
async function rywale() {
  if (!wlaczone()) return arkusz(`<h2>Rywale</h2><p>Gra z innymi działa na koncie. Zaloguj się w Ustawieniach, a zobaczysz innych kapitanów.</p><div class="rz"><button class="btn" data-a="zamknij">Dobrze</button></div>`);
  arkusz(`<h2>Rywale</h2><p class="ryw-ld">Szukam kapitanów na morzu…</p>`); await puls(1);
  try { lista = await C.zapytaj('/rest/v1/gracze?select=user_id,nick,puchary,online_do,tarcza_do,lvl:profil->lvl,kl:profil->kl,pl:profil->pl,wy:profil->wy,th:baza->th&order=puchary.desc,updated_at.desc&limit=60', { method: 'GET' }) || []; }
  catch (e) { return arkusz(`<h2>Rywale</h2><p>Brak połączenia z morzem. Sprawdź internet i spróbuj jeszcze raz.</p><div class="rz"><button class="btn" data-a="rywale">Jeszcze raz</button></div>`); }
  if (!$('.ryw-ld', N)) return; const ja = C.id(), moj = lista.find(g => g.user_id === ja), inni = lista.filter(g => g.user_id !== ja), t = T();
  arkusz(`<h2>Rywale</h2><div class="ryw-ja">${ik('gw')} Twoje puchary: <b>${moj ? moj.puchary : 0}</b>${moj ? ` · miejsce ${lista.indexOf(moj) + 1}` : ''}</div>
    <p class="ryw-o"><b>W grze</b> możesz wyzwać na pojedynek kapitanów. <b>Poza grą</b> możesz najechać wyspę wojskiem i zabrać do 20% złota, drewna, jedzenia i wody.</p>
    <div class="ryw">${inni.length ? inni.map((g, i) => { const on = czas(g.online_do) > t, tz = czas(g.tarcza_do) - t, h = Math.ceil(tz / 3600000);
      return `<div class="ryw-g ${on ? 'on' : ''}"><canvas data-i="${i}"></canvas><div><b>${esc(g.nick)}</b><small>Poziom ${g.lvl || 1} · Twierdza ${g.th || 1} · ${ik('gw')}${g.puchary}</small><small class="st">${on ? 'W grze' : tz > 0 ? `Tarcza: ${sp(h, tz)}` : 'Poza grą'}</small></div>${on ? `<button class="btn" data-a="wyzwij" data-i="${g.user_id}">Pojedynek</button>` : `<button class="btn sz" data-a="najedz" data-i="${g.user_id}" ${tz > 0 ? 'disabled' : ''}>Najedź</button>`}</div>`; }).join('') : '<p>Nikogo jeszcze nie ma. Wyślij grę znajomym!</p>'}</div>
    <div class="rz"><button class="btn sz" data-a="rywale">Odśwież</button><button class="btn" data-a="zamknij">Zamknij</button></div>`);
  N.querySelectorAll('.ryw-g canvas').forEach(c => twarz(c, inni[+c.dataset.i]));
}

/* ---------- najazd na wyspe gracza poza gra: wojsko z Koszar, ta sama bitwa co na archipelagu ---------- */
async function najedz(uid) {
  if (!s().b.koszary || !PB.ileA()) { zamknij(); return tost('Najpierw wyszkol wojsko w Koszarach'); }
  let r; try { r = await C.rpc('najazd_start', { cel: uid }); } catch (e) { return tost('Brak połączenia'); }
  if (r !== 'ok') return tost({ online: 'Ten kapitan właśnie gra. Wyzwij go na pojedynek!', tarcza: 'Ta wyspa jest pod tarczą', brak: 'Nie ma takiej wyspy' }[r] || 'Teraz nie da się tam popłynąć');
  let g; try { g = (await C.zapytaj(`/rest/v1/gracze?select=nick,baza&user_id=eq.${uid}`, { method: 'GET' }))[0]; } catch (e) {}
  if (!g || !g.baza || !g.baza.uk) { C.rpc('najazd_odwolaj', { cel: uid }).catch(() => {}); return tost('Tej wyspy nie da się jeszcze najechać'); }
  PB.atak(-2, { id: uid, nick: g.nick, baza: g.baza });
}
PB.hak.odwolajG = G => { C.rpc('najazd_odwolaj', { cel: G.id }).catch(() => {}); U.wyspa(false); rywale(); };
PB.hak.koniecG = async (G, pr, gw, padli) => {
  U.wyspa(false); arkusz(`<h2>Liczymy łup…</h2>`, { sr: true, twardy: true });
  let r = null; for (let i = 0; i < 3 && !r; i++) { try { r = await C.rpc('najazd_koniec', { cel: G.id, procent: pr, gw }); } catch (e) { await spij(1500); } }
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
  while (czekam === q) { await spij(1500); if (czekam !== q) return; let p; try { p = (await C.zapytaj(`/rest/v1/pojedynki?select=stan,st,wer&id=eq.${q.pid}`, { method: 'GET' }))[0]; } catch (e) { continue; } if (czekam !== q) return;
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
  let g; try { g = (await C.zapytaj(`/rest/v1/gracze?select=nick,puchary,profil&user_id=eq.${p.a}`, { method: 'GET' }))[0]; } catch (e) { return; } if (!g || zajety() || PV) return;
  ton(520, .12, 'triangle', .08, 780); setTimeout(() => ton(780, .16, 'triangle', .08, 1040), 140);
  arkusz(`<div id="pvpZ"><h2>Pojedynek!</h2><canvas class="ryw-tw"></canvas><p><b>${esc(g.nick)}</b> (poziom ${g.profil.lvl || 1}, ${ik('gw')}${g.puchary}) wyzywa Cię na pojedynek kapitanów. Każdy gra swoją talią, a zwycięzca zgarnia puchary.</p><div class="rz"><button class="btn sz" data-a="pvpNie" data-i="${p.id}">Nie teraz</button><button class="btn" data-a="pvpTak" data-i="${p.id}">Do walki!</button></div></div>`, { sr: true, twardy: true });
  twarz($('.ryw-tw', N), g.profil); setTimeout(() => { if ($('#pvpZ', N) && $('[data-i="' + p.id + '"]', N)) { odrz.add(p.id); zamknij(); } }, 100000);
}
setInterval(wyzwania, 4000);
async function przyjmij(pid) {
  zamknij(); let p, g; try { p = (await C.zapytaj(`/rest/v1/pojedynki?select=a,stan&id=eq.${pid}`, { method: 'GET' }))[0]; g = p && (await C.zapytaj(`/rest/v1/gracze?select=profil&user_id=eq.${p.a}`, { method: 'GET' }))[0]; } catch (e) { return tost('Brak połączenia'); }
  if (!p || p.stan !== 'zapr' || !g || !g.profil || !g.profil.talia) return tost('To wyzwanie już wygasło');
  const st = P.nowy(g.profil, P.profil(s(), C.id(), s().im)); st.n = 1; let r; try { r = await C.rpc('pvp_odpowiedz', { pid, tak: true, st0: st }); } catch (e) { return tost('Brak połączenia'); }
  if (r !== 'ok') return tost('To wyzwanie już wygasło'); start({ pid, ja: 'B', st, wer: 1 });
}

/* ---------- pojedynek: ekran ---------- */
const MW = (() => { const g = POZ.w_g; return [1 - g[0] - g[2], g[1] - .03, g[2], g[3]]; })(), ty = () => P.inny(PV.ja);
function start(d) {
  PV = { ...d, kol: Promise.resolve(), zm: T(), sel: -1, widz: d.st.n || 0, mysl: 0 }; U.bezW(); zamknij(); U.ekran = 'pvp'; ekran(); petla(); D.wygrana();
  const st = PV.st; tost(st.kto === PV.ja ? 'Zaczynasz!' : 'Zaczyna rywal');
}
function ekran() {
  const o = PV.st[ty()].p, a = POZ.w_a, g = POZ.w_g, kl = s().kl;
  E.innerHTML = `<div class="swiat wej pvp" style="background-image:url(img/poklad.jpg)"><div id="pw" style="${box(MW)}"><div class="post"><canvas class="sp"></canvas><canvas class="at" style="left:${(a[0] - g[0]) / g[2] * 100}%;top:${(a[1] - g[1]) / g[3] * 100}%;width:${a[2] / g[2] * 100}%;height:${a[3] / g[3] * 100}%"></canvas></div></div>${U.bohater()}</div>
    <div class="wrog" id="hw"></div><div class="pvp-zr" id="zr"></div><div class="ja"><div class="zal" id="zl"></div><div id="hg"></div></div><button class="pvp-pd" id="pd">Poddaj się</button>
    <button class="btn ml kon" id="kt"></button><button class="umi" id="um" aria-label="${S.UMIEJ[kl].n}">${fk(S.UMIEJ[kl].i, 'kw2')}<em>1</em></button><button class="umi gk-br" id="br" hidden></button><div class="gk-rum" id="en"></div><div class="opis" id="op"></div><div class="reka" id="rk"></div>`;
  U.rysuj($('#pw .sp'), 'g', o); U.rysuj($('#pw .at'), 'a', o);
  const R = $('#rk'); R.addEventListener('pointerdown', e => e.stopPropagation()); R.addEventListener('click', e => { e.stopPropagation(); const k = e.target.closest('.kar'); if (k) kliknij(+k.dataset.i); });
  for (const [id, f] of [['kt', () => akcja(st => P.koniec(st, PV.ja))], ['um', () => PV.sel === 'um' ? akcja(st => P.umiej(st, PV.ja)) : wybierz('um')], ['br', () => PV.sel === 'br' ? akcja(st => P.tnij(st, PV.ja)) : wybierz('br')], ['pd', poddaj]])
    $('#' + id).addEventListener('click', e => { e.stopPropagation(); D.klik(); f(); });
  odswiez(true);
}
const hpH = x => `<div class="hp ${x.b || x.pa ? 'osl' : ''}"><i style="transform:scaleX(${x.hp / x.max})"></i><span>${x.hp} / ${x.max}${x.b + x.pa ? ` +${x.b + x.pa}` : ''}</span></div>`;
const stanyX = x => stany({ ...x, kl: x.kol, ogl: x.ogl }, x.moce);
const zalH = x => x.zal.map(z => `<button type="button" tabindex="-1" aria-label="${S.KARTY[z.k] ? S.KARTY[z.k].n : ''}">${fk(obr(z.k), 'kw2')}<span>${z.d || z.b || z.h || z.pa || z.og || z.kw || '★'}</span></button>`).join('');
function odswiez(nowe) {
  if (!PV || U.ekran !== 'pvp') return; const st = PV.st, ja = st[PV.ja], on = st[ty()], moja = st.kto === PV.ja && !st.wyg;
  $('#hw').innerHTML = `<b>${esc(on.p.nick)}</b>${hpH(on)}<div>${stanyX(on)}</div><small class="pvp-in">${ik('karty')} ${on.reka.length} &nbsp; ${ik('rum')} ${on.en}/${on.enMax}${on.bron ? ` &nbsp; ${fk(obr(on.bron.k), 'kw2')} ${on.bron.d}` : ''}</small>`;
  $('#zr').innerHTML = zalH(on); $('#zl').innerHTML = zalH(ja);
  const hg = $('#hg'); hg.innerHTML = `<b></b>${hpH(ja)}<div>${stanyX(ja)}</div>`;
  const ilu = Math.max(ja.enMax, ja.en); $('#en').innerHTML = `<b>${ja.en}</b>${Array.from({ length: ilu }, (x, i) => `<i class="${i < ja.en ? 'pel' : 'pus2'}">${ik('rum')}</i>`).join('')}`;
  const kt = $('#kt'); kt.disabled = !moja; kt.innerHTML = moja ? `Koniec tury${Math.min(ja.en, S.RUM.zapas) ? `<small>odkładasz ${Math.min(ja.en, S.RUM.zapas)}</small>` : ''}` : `Tura rywala<small>${on.p.nick.slice(0, 14)}</small>`;
  const um = $('#um'); um.classList.toggle('no', !P.mozeUm(st, PV.ja)); um.classList.toggle('go', P.mozeUm(st, PV.ja)); um.classList.toggle('sel', PV.sel === 'um');
  const B = $('#br'); B.hidden = !ja.bron; if (ja.bron) { B.innerHTML = `${fk(obr(ja.bron.k), 'kw2')}<em>${ja.bron.d + ja.p.sila + ja.si}</em><span>${ja.bron.n}</span>`; B.classList.toggle('no', !P.mozeBron(st, PV.ja)); B.classList.toggle('go', P.mozeBron(st, PV.ja)); B.classList.toggle('sel', PV.sel === 'br'); }
  const n = ja.reka.length, kx = Math.min(14, n > 1 ? 58 / (n - 1) : 0), was = PV.ids || new Set();
  $('#rk').innerHTML = ja.reka.map((c, i) => karta(c, P.licz(st, PV.ja, c), `data-i="${i}" style="--i:${i - (n - 1) / 2};--kx:${kx};--kr:${kx * .16}"`, (!moja || P.koszt(st, PV.ja, c) > ja.en ? 'no' : P.warunki(st, PV.ja, c).length ? 'akt' : '') + (PV.sel === i ? ' sel' : ''), 0, P.warunki(st, PV.ja, c), P.koszt(st, PV.ja, c))).join('');
  let op = 0; $('#rk').querySelectorAll('.kar').forEach((k, i) => { if (!was.has(ja.reka[i].id)) k.animate([{ transform: 'translate(-60cqw,30cqw) rotate(-30deg)', opacity: 0 }, {}], { duration: 280, delay: op++ * 70, fill: 'backwards', easing: 'ease-out' }); }); PV.ids = new Set(ja.reka.map(c => c.id));
  opis(); $('#pd').hidden = !!st.wyg;
}
function opis() {
  const st = PV.st, ja = st[PV.ja], moja = st.kto === PV.ja, o = $('#op'), stoi = T() - PV.zm > 95000;
  if (st.wyg) return void (o.innerHTML = '');
  if (!moja) return void (o.innerHTML = stoi ? `Rywal milczy. <button class="btn ml" id="wk">Wygraj walkowerem</button>` : 'Tura rywala…', stoi && $('#wk').addEventListener('click', e => { e.stopPropagation(); walkower(); }), o.style.pointerEvents = stoi ? 'auto' : '');
  o.style.pointerEvents = '';
  if (PV.sel === 'um') { const Q = S.UMIEJ[ja.p.kl]; return void (o.innerHTML = `<b>${Q.n}</b>: ${Q.o(ja.p.umV)}. ${ja.um ? 'W tej turze już użyta.' : ja.en < 1 ? 'Brakuje rumu.' : 'Stuknij jeszcze raz, żeby użyć.'}`); }
  if (PV.sel === 'br' && ja.bron) return void (o.innerHTML = `<b>${S.KARTY[ja.bron.k].n}</b>: zadajesz ${ja.bron.d + ja.p.sila + ja.si}, za darmo, raz na turę. Stuknij jeszcze raz.`);
  const c = ja.reka[PV.sel]; o.innerHTML = c ? (P.koszt(st, PV.ja, c) > ja.en ? 'Brakuje rumu.' : 'Stuknij jeszcze raz, żeby zagrać.') : '';
}
function wybierz(i) { PV.sel = PV.sel === i ? -1 : i; odswiez(); }
function kliknij(i) { if (!PV || PV.st.kto !== PV.ja || PV.st.wyg) return tost('Teraz tura rywala'); if (PV.sel === i) { const c = PV.st[PV.ja].reka[i]; if (!akcja(st => P.graj(st, PV.ja, i))) { D.blok(); tost(P.koszt(PV.st, PV.ja, c) > PV.st[PV.ja].en ? 'Brakuje rumu' : 'Tej karty nie da się teraz zagrać'); } } else { ton(520, .05, 'triangle', .05, 460); wybierz(i); } }

/* ruch: licze u siebie, pokazuje, wysylam; kolejka pilnuje, zeby ruchy szly po kolei */
function akcja(f) {
  if (!PV || PV.st.wyg || PV.st.kto !== PV.ja) return false; const st = PV.st, k = st.ev.length; if (!f(st)) return false;
  st.n = (st.n || 0) + 1; for (let i = k; i < st.ev.length; i++) st.ev[i].n = st.n; if (st.ev.length > 80) st.ev = st.ev.slice(-80); PV.widz = st.n; PV.sel = -1; PV.zm = T();
  pokaz(st.ev.slice(k), true); odswiez(); wyslij(); if (st.wyg) setTimeout(() => koniec(), 1200); return true;
}
function wyslij() {
  const q = PV, kopia = JSON.parse(JSON.stringify(q.st));
  q.kol = q.kol.then(async () => { for (let p = 0; p < 5; p++) { try { const r = await C.rpc('pvp_ruch', { pid: q.pid, w0: q.wer, st1: kopia }); if (r === 'ok') { q.wer++; return; } if (r === 'wer') { const x = (await C.zapytaj(`/rest/v1/pojedynki?select=wer&id=eq.${q.pid}`, { method: 'GET' }))[0]; if (x) q.wer = x.wer; continue; } return; } catch (e) { await spij(1200 * (p + 1)); } } if (PV === q) tost('Słabe połączenie z rywalem'); });
}
async function petla() {
  const q = PV; while (PV === q) {
    await spij(q.st.kto === q.ja && !q.st.wyg ? 2500 : 1100); if (PV !== q || document.hidden) continue;
    let p; try { p = (await C.zapytaj(`/rest/v1/pojedynki?select=stan,st,wer,wygral&id=eq.${q.pid}`, { method: 'GET' }))[0]; } catch (e) { continue; } if (PV !== q || !p) continue;
    if (p.st && (p.st.n || 0) > (q.st.n || 0)) { const nowe = (p.st.ev || []).filter(e => e.n > q.widz); q.st = p.st; q.wer = p.wer; q.widz = p.st.n; q.zm = T(); q.sel = -1; pokaz(nowe, false); odswiez(); if (q.st.kto === q.ja && !q.st.wyg) { ton(660, .1, 'triangle', .07, 880); tost('Twoja tura!'); } }
    else if (q.st.kto !== q.ja) opis();
    if (p.stan === 'koniec' || p.stan === 'odrz') return koniec(p);
  }
}
function walkower() { const q = PV; if (!q || q.st.wyg) return; const st = q.st; st.wyg = q.ja; st.n = (st.n || 0) + 1; st.ev.push({ t: 'walkower', n: st.n }); q.widz = st.n; wyslij(); odswiez(); setTimeout(() => koniec(), 600); }
function poddaj() { if (!PV || PV.st.wyg) return; const b = $('#pd'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Na pewno?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Poddaj się'; } }, 2500); return; } const q = PV; C.rpc('pvp_poddaj', { pid: q.pid }).catch(() => {}); q.st.wyg = P.inny(q.ja); koniec({ wygral: 'x' }); }
async function koniec(p) {
  const q = PV; if (!q || q.kon) return; q.kon = 1; await q.kol.catch(() => {}); if (PV !== q) return; PV = null;
  const wyg = p && p.wygral ? p.wygral === C.id() : q.st.wyg === q.ja, o = q.st[P.inny(q.ja)].p, odrzucil = p && p.stan === 'odrz', s0 = s();
  let zl = 0; s0.pvpW = s0.pvpW || []; if (wyg && !s0.pvpW.includes(q.pid)) { zl = 40 + 8 * Math.min(30, o.lvl || 1); s0.g += zl; s0.pvpW = [...s0.pvpW, q.pid].slice(-30); S.dodajXp(s0, 15); zapisz(); }
  U.ekran = 'wyspa'; U.wyspa(); wyg ? D.wygrana() : D.porazka();
  arkusz(`<h2>${wyg ? 'Zwycięstwo!' : 'Porażka'}</h2><p>${wyg ? `${esc(o.nick)} ${q.st.ev.some(e => e.t === 'walkower') ? 'nie wrócił do walki' : 'pada na deski'}. Puchary: +30.` : `${esc(o.nick)} był tym razem lepszy. Puchary: −10.`}</p>${zl ? `<div class="da"><b>Nagroda</b>${ik('g')} ${zl} złota, +15 doświadczenia</div>` : ''}<div class="rz"><button class="btn sz" data-a="rywale">Rywale</button><button class="btn" data-a="zamknij">Na wyspę</button></div>`, { sr: true });
}

/* ---------- co sie stalo: liczby nad kapitanami, karta rywala na srodku ---------- */
const KOL = { og: '#ffb05a', kw: '#ff8a9a', na: '#ffd84f', un: '#bff0e0', si: '#ffd84f', ogl: '#ffd84f', st: '#d7b4ff', wy: '#d7b4ff', kol: '#ffd84f' }, NAZ = { kw: 'Krwawienie', na: 'Namiar', un: 'Unik', og: 'Ogień', st: 'Strach', wy: 'Wyłom', si: 'Siła', kol: 'Kolce', ogl: 'Ogłuszenie' };
function liczba(kto, t, kol) { const sw = $('.swiat'); if (!sw) return; const p = kto === PV.ja ? POZ.w_g : MW, e = document.createElement('div'); e.className = 'num'; e.textContent = t; e.style.cssText = `left:${(p[0] + p[2] / 2) * 100 + Math.random() * 12 - 6}%;top:${(p[1] + p[3] * .3) * 100}%;color:${kol}`; sw.append(e); setTimeout(() => e.remove(), 950); }
const drgnij = kto => (kto === PV.ja ? $('#wg') : $('#pw'))?.animate([{ translate: '0 0' }, { translate: '-2cqw 0' }, { translate: '2cqw 0' }, { translate: '0 0' }], { duration: 260 });
async function pokaz(ev, moje) {
  const q = PV; for (const e of ev) { if (PV !== q) return; const k = e.kto, d = !moje && ['karta', 'cios', 'umie', 'ciosB'].includes(e.t) ? 240 : 60;
    if (e.t === 'karta' && !moje && S.KARTY[e.k]) { const x = document.createElement('div'); x.className = 'pvp-pok'; x.innerHTML = karta({ k: e.k, u: e.u }); N.append(x); x.animate([{ transform: 'translate(-50%,-40%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-80%) scale(.7)', opacity: 0 }], { duration: 1300 }); setTimeout(() => x.remove(), 1300); ton(300, .08, 'triangle', .06, 420); await spij(500); }
    else if (e.t === 'cios') { if (e.v > 0) { liczba(k, '−' + e.v, e.rodz === 'og' ? KOL.og : e.rodz === 'kw' ? KOL.kw : '#fff'); drgnij(k); ton(140 + Math.random() * 40, .09, 'square', .07, 70); } else if (e.blok) liczba(k, 'Blok', '#9fd0ff'); }
    else if (e.t === 'lecz' && e.v) liczba(k, '+' + e.v, '#6af08a'); else if (e.t === 'oslona') liczba(k, '+' + e.v, '#9fd0ff'); else if (e.t === 'unik') liczba(k, 'Unik!', '#bff0e0');
    else if (e.t === 'stan' && NAZ[e.s]) liczba(k, `${NAZ[e.s]} ${e.v}`, KOL[e.s]); else if (e.t === 'umie' && !moje) tost(`Rywal: ${S.UMIEJ[e.k].n}`); else if (e.t === 'zaciag' && S.KARTY[e.k]) liczba(k, S.KARTY[e.k].n, '#ffd84f');
    else if (e.t === 'pada') { (k === PV.ja ? $('#wg') : $('#pw'))?.animate([{ opacity: 1 }, { opacity: 0, translate: '0 6cqw' }], { duration: 700, fill: 'forwards' }); }
    else if (e.t === 'ogluszony') liczba(k, 'Ogłuszony!', '#ffd84f');
    await spij(d); }
}

Object.assign(A, {
  rywale, najedz: e => najedz(e.dataset.i), wyzwij: e => wyzwij(e.dataset.i),
  pvpAnuluj: () => { const q = czekam; czekam = null; if (q) C.rpc('pvp_poddaj', { pid: q.pid }).catch(() => {}); zamknij(); },
  pvpNie: e => { const id = +e.dataset.i; odrz.add(id); zamknij(); C.rpc('pvp_odpowiedz', { pid: id, tak: false, st0: null }).catch(() => {}); },
  pvpTak: e => przyjmij(+e.dataset.i)
});
setInterval(() => { if (!PV) raporty(); }, 5000);
return { rywale, puls, get PV() { return PV; } };
};

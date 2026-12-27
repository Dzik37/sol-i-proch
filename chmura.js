/* Konto gracza i zapis w chmurze (Supabase, przez zwykle fetch, bez bibliotek).
   Gra (ui.js) startuje dopiero, gdy wiadomo, ktory zapis jest najnowszy: ten z telefonu czy ten z konta.
   Bez KONFIG albo bez internetu gra dziala jak dawniej, na zapisie z tego urzadzenia. */
(function () {
  const K = window.KONFIG || {}, U = (K.SUPABASE_URL || '').replace(/\/+$/, ''), KEY = K.SUPABASE_KEY || '';
  const KL = 'solproch1', KS = 'solproch_sesja', KT = 'solproch1_t', KU = 'solproch1_u', KB = 'solproch_bez';
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  let sesja = null, czas = null, wysyla = false, znowu = false, stanTxt = '';
  try { sesja = JSON.parse(ls.get(KS)); } catch (e) {}

  function startGry() {
    if (window._uiStart) return; window._uiStart = 1;
    const o = document.getElementById('logw'); if (o) o.remove(); if (window.TYLKO_KONTO) return window.TYLKO_KONTO(); // staty.html: samo logowanie, bez gry
    const wczytaj = n => { const sc = document.createElement('script'); sc.src = 'ui.js'; sc.onerror = () => { sc.remove(); if (n < 4) setTimeout(wczytaj, 600 * n, n + 1); }; document.body.appendChild(sc); };
    Promise.race([Promise.resolve(window.GL_GOTOWE).catch(() => {}), new Promise(r => setTimeout(r, 25000))]).then(() => wczytaj(1)); // najpierw 3D (gl/start.js)
  }
  const wlaczona = !!(U && KEY) && !/claude|anthropic/.test(location.hostname); // w artefakcie Claude gra jak dawniej, konta sa w aplikacji
  window.CHMURA = {
    wlaczona, konto: () => sesja && sesja.user && sesja.user.email,
    zmiana() { if (!sesja) return; ls.set(KT, String(Date.now())); clearTimeout(czas); czas = setTimeout(wyslij, 4000); },
    teraz() { if (sesja) { clearTimeout(czas); return wyslij(); } },
    async wyloguj() { if (sesja) { clearTimeout(czas); await wyslij().catch(() => {}); fetch(U + '/auth/v1/logout', { method: 'POST', headers: nag() }).catch(() => {}); }
      sesja = null; CHMURA.koniec = true; [KS, KL, KT, KB].forEach(ls.del); ls.set(KU, 'wylogowany'); location.reload(); },
    zaloguj() { ls.del(KB); location.reload(); },
    stan: () => stanTxt,
    id: () => sesja && sesja.user && sesja.user.id,
    /* zapytanie do bazy z odswiezona sesja (gra ze znajomymi) */
    async zapytaj(sciezka, opt = {}) { if (!sesja || !(await odswiez())) throw Object.assign(new Error('Zaloguj się, żeby grać z innymi'), { kod: 401 }); return api(sciezka, opt); },
    rpc: (f, a) => CHMURA.zapytaj('/rest/v1/rpc/' + f, { method: 'POST', body: JSON.stringify(a) }),
    /* przy zamykaniu karty: zwykle fetch moze nie zdazyc, keepalive zdazy */
    wyslijWTle(sciezka, metoda, cialo) { if (!sesja) return; try { fetch(U + sciezka, { method: metoda, keepalive: true, headers: nag({ Prefer: 'return=minimal' }), body: JSON.stringify(cialo) }); } catch (e) {} }
  };
  if (!wlaczona) return startGry();

  const nag = (x = {}) => Object.assign({ apikey: KEY, 'Content-Type': 'application/json' }, sesja ? { Authorization: 'Bearer ' + sesja.access_token } : {}, x);
  async function api(sciezka, opt = {}) {
    const r = await fetch(U + sciezka, Object.assign({}, opt, { headers: nag(opt.headers) }));
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) { const b = new Error((j && (j.msg || j.error_description || j.message || j.error)) || ('Błąd ' + r.status)); b.kod = r.status; b.j = j; throw b; }
    return j;
  }
  function zapiszSesje(j) {
    sesja = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } };
    ls.set(KS, JSON.stringify(sesja));
  }
  async function odswiez() {
    if (!sesja) return false; if (Date.now() / 1000 < sesja.expires_at - 60) return true;
    try { zapiszSesje(await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: sesja.refresh_token }) })); return true; }
    catch (e) { if (e.kod >= 400 && e.kod < 500) { sesja = null; ls.del(KS); } return false; }
  }
  async function pobierz() {
    const l = await api(`/rest/v1/zapisy?select=stan,updated_at&user_id=eq.${sesja.user.id}`, { method: 'GET' });
    return l && l[0] ? l[0] : null;
  }
  async function wyslij() {
    if (!sesja) return; if (wysyla) { znowu = true; return; } wysyla = true;
    try {
      const txt = ls.get(KL); if (!txt || !(await odswiez())) return;
      const t = +ls.get(KT) || Date.now();
      await api('/rest/v1/zapisy?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: `{"user_id":"${sesja.user.id}","updated_at":"${new Date(t).toISOString()}","stan":${txt}}` });
      stanTxt = 'Zapisano w chmurze ' + new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { stanTxt = 'Brak połączenia, zapis na telefonie. Wyślę, gdy wróci internet.'; clearTimeout(czas); czas = setTimeout(wyslij, 30000); }
    finally { wysyla = false; if (znowu) { znowu = false; wyslij(); } }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && sesja) { clearTimeout(czas); wyslij(); } });
  addEventListener('online', () => { if (sesja) wyslij(); });

  /* ktory zapis wygrywa: nowszy; zapis innego konta na tym telefonie nigdy nie trafia na Twoje konto */
  async function zgraj() {
    if (window.TYLKO_KONTO) return startGry();
    let r = null;
    try { if (!(await odswiez())) return ekran('Sesja wygasła, zaloguj się jeszcze raz.'); r = await pobierz(); }
    catch (e) { stanTxt = 'Brak internetu: gram na zapisie z telefonu.'; return startGry(); }
    const mojeId = sesja.user.id, lokU = ls.get(KU), lokT = +ls.get(KT) || 0, lok = ls.get(KL);
    if (lokU && lokU !== mojeId) { ls.del(KL); ls.del(KT); if (r) { ls.set(KL, JSON.stringify(r.stan)); ls.set(KT, String(Date.parse(r.updated_at))); } }
    else if (r && (!lok || Date.parse(r.updated_at) > lokT)) { ls.set(KL, JSON.stringify(r.stan)); ls.set(KT, String(Date.parse(r.updated_at))); }
    else if (lok) { if (!lokT) ls.set(KT, String(Date.now())); wyslij(); }
    ls.set(KU, mojeId); ls.del(KB); startGry();
  }

  /* ---------- ekran logowania ---------- */
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function ekran(info = '', tryb = 'log') {
    let o = document.getElementById('logw'); if (!o) { o = document.createElement('div'); o.id = 'logw'; (document.getElementById('st') || document.body).appendChild(o); }
    const nowe = tryb === 'nowe', reset = tryb === 'reset';
    o.innerHTML = `<form class="logk" novalidate><h1>Sól i Proch</h1><p class="logp">${nowe ? 'Ustaw nowe hasło do konta.' : reset ? 'Podaj e-mail, wyślę link do zmiany hasła.' : 'Zaloguj się, a wyspa, talia i kapitan zapiszą się na Twoim koncie. Zagrasz na każdym telefonie.'}</p>
      ${nowe ? '' : '<label>E-mail<input name="e" type="email" autocomplete="email" required></label>'}
      ${reset ? '' : `<label>Hasło<input name="h" type="password" autocomplete="${nowe ? 'new-password' : 'current-password'}" minlength="6" required></label>`}
      <p class="loginfo" role="status">${esc(info)}</p>
      ${nowe ? '<button class="btn" data-l="ustaw">Zapisz hasło</button>' : reset ? '<button class="btn" data-l="wyslij">Wyślij link</button><button type="button" class="btn sz" data-l="wroc">Wróć</button>'
        : '<button class="btn" data-l="log">Zaloguj</button><button type="button" class="btn sz" data-l="zaloz">Załóż konto</button><button type="button" class="logl" data-l="reset">Nie pamiętam hasła</button><button type="button" class="logl" data-l="bez">Graj bez konta (zapis tylko na tym telefonie)</button>'}</form>`;
    const f = o.querySelector('form'), inf = o.querySelector('.loginfo'), pole = n => (f.elements[n] || {}).value || '';
    const zajety = b => o.querySelectorAll('button').forEach(x => x.disabled = b);
    const dzialaj = async co => {
      const e = pole('e').trim(), h = pole('h');
      if (co === 'bez') { ls.set(KB, '1'); if (ls.get(KU) === 'wylogowany') ls.del(KU); return startGry(); }
      if (co === 'reset') return ekran('', 'reset');
      if (co === 'wroc') return ekran();
      if (['log', 'zaloz', 'wyslij'].includes(co) && !/^\S+@\S+\.\S+$/.test(e)) { inf.textContent = 'Wpisz poprawny e-mail.'; return; }
      if (['log', 'zaloz', 'ustaw'].includes(co) && h.length < 6) { inf.textContent = 'Hasło musi mieć co najmniej 6 znaków.'; return; }
      zajety(true); inf.textContent = 'Chwila…';
      try {
        if (co === 'log') { zapiszSesje(await api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: e, password: h }) })); return zgraj(); }
        if (co === 'zaloz') {
          const j = await api('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: e, password: h }) });
          if (j && j.access_token) { zapiszSesje(j); return zgraj(); }
          inf.textContent = 'Konto założone! Kliknij link w e-mailu, a potem zaloguj się tutaj.'; zajety(false); return;
        }
        if (co === 'wyslij') { await api('/auth/v1/recover', { method: 'POST', body: JSON.stringify({ email: e, redirect_to: location.origin + location.pathname }) }); inf.textContent = 'Jeśli to konto istnieje, link już leci na Twój e-mail.'; zajety(false); return; }
        if (co === 'ustaw') { await api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: h }) }); return zgraj(); }
      } catch (b) {
        const m = b.message || '';
        inf.textContent = /invalid login/i.test(m) ? 'Zły e-mail albo hasło.' : /not confirmed/i.test(m) ? 'Najpierw potwierdź e-mail (link w skrzynce).' : /already registered|already exists/i.test(m) ? 'To konto już istnieje. Zaloguj się.' : /rate|too many/i.test(m) ? 'Za dużo prób. Spróbuj za kilka minut.' : b.kod ? m : 'Brak połączenia z internetem.';
        zajety(false);
      }
    };
    o.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); dzialaj(b.dataset.l); }));
    f.addEventListener('submit', ev => { ev.preventDefault(); dzialaj(nowe ? 'ustaw' : reset ? 'wyslij' : 'log'); });
  }

  /* powrot z linku w e-mailu (potwierdzenie konta albo zmiana hasla) */
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('access_token')) {
    history.replaceState(null, '', location.pathname + location.search);
    api('/auth/v1/user', { method: 'GET', headers: { Authorization: 'Bearer ' + h.get('access_token') } }).then(u => {
      zapiszSesje({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600, user: u });
      h.get('type') === 'recovery' ? ekran('', 'nowe') : zgraj();
    }).catch(() => ekran('Link wygasł. Zaloguj się albo poproś o nowy.'));
  } else if (h.get('error_description')) { history.replaceState(null, '', location.pathname); ekran(h.get('error_description').replace(/\+/g, ' ')); }
  else if (sesja) zgraj();
  else if (ls.get(KB)) startGry();
  else ekran();
})();

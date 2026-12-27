/* Dźwięki: jeden plik z efektami i pętla muzyki (dane w dzwieki_dane.js, robi je dzwieki/zrob.py).
   DZW.gra(nazwa) gra próbkę z drobną losową różnicą wysokości; DZW.ton(...) zamienia dawne piknięcia na próbki. */
window.DZW = (() => {
  let c = null, ef = null, mu = null, S = null, stan = 0, szyna = null, mb = null, fl = null, mz = null, tryb = '', wl = () => 1, mw = () => 1, zywe = 0, scisz = 0;
  const ost = {}, GR = {}, los = (a, b) => a + Math.random() * (b - a), ogr = (x, a, b) => Math.max(a, Math.min(b, x));
  const bajty = t => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  const dek = b => new Promise((ok, zle) => { const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100), p = o.decodeAudioData(b, ok, zle); p?.catch?.(zle); });
  /* znacznik na początku pliku mówi, o ile dekoder przesunął dźwięk */
  const przes = b => { const d = b.getChannelData(0); for (let i = 0; i < 17640; i++) if (Math.abs(d[i]) > .3) return i / b.sampleRate - .05; return .025; };
  function wczytaj() {
    if (stan) return; stan = 1; const e = document.createElement('script'); e.src = 'dzwieki_dane.js'; e.onerror = () => { stan = 0; e.remove(); };
    e.onload = async () => { try { const D = window.DZW_DANE; delete window.DZW_DANE; S = D.s; for (const k in S) { const g = k.replace(/\d$/, ''); (GR[g] = GR[g] || []).push(k); } const b = await dek(bajty(D.e)); ef = [b, przes(b)]; stan = 2; const m = await dek(bajty(D.mu)); mu = [m, przes(m) + D.m[0], D.m[1]]; graM(); } catch (q) { console.warn('dzwieki', q); } };
    document.head.append(e);
  }
  function kont() {
    if (c) return c; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; c = new A(); szyna = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .004; k.release.value = .16; szyna.gain.value = .85; szyna.connect(k).connect(c.destination);
    mb = c.createGain(); mb.gain.value = 0; fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(mb).connect(c.destination); return c;
  }
  const obudz = () => { if (!wl()) return; try { kont(); if (c && c.state !== 'running' && !document.hidden) c.resume(); graM(); } catch (e) {} };
  for (const z of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(z, obudz, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!c) return; document.hidden ? c.suspend() : wl() && c.resume(); });
  /* co ma przyciszyc muzyke na chwile */
  const SOLO = { wygrana: 3.4, porazka: 3, boss: 2.8, nagroda: 1.5, awans: 2, bitwa: 1.3 };
  function gra(n, { g = 1, r = 1, op = 0, roz = .05, co = 45 } = {}) {
    if (!wl() || stan < 2) return false; if (!kont() || c.state !== 'running') return true;
    const t = performance.now() + op * 1000; if (Math.abs(t - (ost[n] ?? -1e9)) < co || zywe > 22 && !SOLO[n]) return true; ost[n] = t;
    const G = S[n] ? [n] : GR[n]; if (!G) return false; let k = G[Math.random() * G.length | 0]; if (G.length > 1 && k === G.o) k = G[(G.indexOf(k) + 1) % G.length]; G.o = k;
    const [p, d] = S[k], z = c.createBufferSource(), v = c.createGain(), q = r * (SOLO[n] ? 1 : 1 + los(-roz, roz)), w = c.currentTime + op; z.buffer = ef[0]; z.playbackRate.value = q; v.gain.value = g * (SOLO[n] ? 1 : los(.88, 1)); z.connect(v).connect(szyna); z.start(w, p + ef[1], d); zywe++; z.onended = () => { zywe--; };
    if (SOLO[n]) { scisz = Math.max(scisz, w + SOLO[n]); glosnoscM(); setTimeout(glosnoscM, (scisz - c.currentTime) * 1000 + 40); } return true;
  }
  /* dawny ton (czestotliwosc, czas, ksztalt, glosnosc, koniec) -> pasujaca probka */
  const lut = (f, g, op) => { const k = f < 330 ? 0 : f < 660 ? 1 : 2; return gra('lutnia' + k, { g, r: ogr(f / [220, 440, 880][k], .4, 2.4), op, roz: .004, co: 25 }); };
  function ton(f, t = .12, typ = 'triangle', g = .12, f2 = f, op = 0) {
    if (stan < 2) return false; const v = ogr(g * 4.2, .06, 1), sr = Math.sqrt(f * Math.max(30, f2)), q = f2 / f;
    if (typ === 'sawtooth') return f < 320 && f2 < 320 ? gra(t > .5 ? 'grom' : 'swist', { g: v * .7, r: ogr(sr / 150, .5, 1.1), op }) : gra('swist', { g: v, r: ogr(sr / 800, .55, 1.7), op });
    if (typ === 'square') return f < 420 ? gra(g >= .17 ? 'ciezki' : q < .75 ? 'cios' : 'klik', { g: v * .9, r: ogr(q < .75 ? f / 170 : f / 420, .6, 1.5), op }) : gra(q < .7 ? 'stal' : 'klik', { g: v * .8, r: ogr(q < .7 ? f / 1000 : f / 620, .7, 1.8), op });
    if (typ === 'sine' && f < 260) return gra('tup', { g: v, r: ogr(f / 120, .6, 1.5), op });
    if (typ === 'sine' && q < .6) return gra('plusk', { g: v * .7, r: ogr(f / 500, .7, 1.4), op });
    if (f >= 1300) return gra(q < .8 ? 'stal' : 'iskra', { g: v * .7, r: ogr(f / 1900, .7, 1.5), op });
    if (q < .55 && f < 420) return gra('klik', { g: v, r: ogr(f / 400, .55, 1), op });
    lut(f, v, op); if (Math.abs(Math.log2(q)) > .2) lut(f2, v * .8, op + Math.min(.075, t * .45)); return true;
  }
  /* muzyka: ta sama petla, na wyspie cicha i przytlumiona, w walce pelna */
  const TR = { wyspa: [.13, 1100, .94], morze: [.16, 1700, 1], walka: [.23, 15000, 1], cicho: [0, 900, 1] };
  function glosnoscM() { if (!c || !mb) return; const [g, f, r] = TR[tryb] || TR.cicho, t = c.currentTime, on = wl() && mw() ? 1 : 0; mb.gain.setTargetAtTime(g * on * (scisz > t + .05 ? .12 : 1), t, scisz > t + .05 ? .06 : .5); fl.frequency.setTargetAtTime(f, t, .5); mz?.playbackRate.setTargetAtTime(r, t, .3); }
  function graM() { if (!c || !mu || !wl() || !mw() || !tryb || tryb === 'cicho') return; if (!mz) { mz = c.createBufferSource(); mz.buffer = mu[0]; mz.loop = true; mz.loopStart = mu[1]; mz.loopEnd = mu[1] + mu[2]; mz.connect(fl); mz.start(0, mu[1]); } glosnoscM(); }
  const muz = q => { if (q !== tryb) { tryb = q; graM(); glosnoscM(); } };
  const ustaw = () => { if (!wl()) c?.suspend(); else obudz(); if (mz && !(wl() && mw())) { mz.stop(); mz = null; } graM(); glosnoscM(); };
  const start = (a, b) => { wl = a; mw = b; const w = () => setTimeout(wczytaj, 900); document.readyState === 'complete' ? w() : addEventListener('load', w); };
  return { gra, ton, muz, ustaw, start, kont, get gotowe() { return stan === 2; }, get stan() { return { stan, k: c?.state, ef: !!ef, mu: !!mu, gra: !!mz, tryb, zywe, przes: ef?.[1], n: S && Object.keys(S).length }; } };
})();

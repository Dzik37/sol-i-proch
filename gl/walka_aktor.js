/* Postać w walce: rig + przesunięcia sceniczne (doskok, odskok, zgniot). Wspólny stan walki W. */
import * as THREE from 'three';
import { Rig, KLIPY, PETLE, clamp, lerp, gladko, TAU } from './kit.js';
import { E } from './swiat.js';
import { postac, KLIPY2 } from './postacie.js';
import { X, tw, cz, krag, stop, drobiny, dekal, wstrzas, kolo } from './walka_efekty.js';
const V3 = THREE.Vector3, PI = Math.PI, S = Math.sin;
export const W = { g: null, w: [], cel: 0, zal: [], S: null }; // kapitan, wrogowie, wybrany cel, załoga
const k = (czas, ud, sl) => ({ czas, ud, sl });
/* ruchy, których nie ma w zestawie: kości spoza modelu są pomijane */
export const KL = { ...KLIPY, ...KLIPY2,
  ryk: k(.95, .34, { root: [[0], [.2, -.1, 0, 0, 0, -.04, -.1, 1.08, .88, 1.08], [.38, .08, 0, 0, 0, .06, .14, .95, 1.12, .95], [.7, .06, 0, 0, 0, .05, .12, .97, 1.09, .97], [1]], tulow: [[0], [.2, .2, 0, 0], [.38, -.35, 0, 0], [.5, -.35, .08, 0], [.6, -.35, -.08, 0], [.7, -.33, .06, 0], [1]], glowa: [[0], [.2, .3, 0, 0], [.38, -.45, 0, 0], [.7, -.4, 0, 0], [1]], szczeka: [[0], [.2, 0], [.38, .85, 0, 0], [.7, .8, 0, 0], [1]], ramieL: [[0], [.38, -.6, 0, 1.3], [.7, -.6, 0, 1.2], [1]], ramieR: [[0], [.38, -.6, 0, -1.3], [.7, -.6, 0, -1.2], [1]], ogon: [[0], [.38, .4, 0, 0], [1]] }),
  splun: k(.75, .3, { root: [[0], [.3, -.16, 0, 0, 0, .04, -.2, .94, 1.08, .92], [.44, .16, 0, 0, 0, 0, .24, 1.05, .94, 1.12], [.75, .1, 0, 0, 0, 0, .14], [1]], tulow: [[0], [.3, -.25, 0, 0], [.44, .3, 0, 0], [.75, .22, 0, 0], [1]], glowa: [[0], [.3, -.45, 0, 0], [.44, .22, 0, 0], [.75, .16, 0, 0], [1]], szczeka: [[0], [.3, .1, 0, 0], [.42, .9, 0, 0], [.75, .75, 0, 0], [1]], ramieL: [[0], [.3, .4, 0, .4], [.44, -.3, 0, .7], [1]], ramieR: [[0], [.3, .4, 0, -.4], [.44, -.3, 0, -.7], [1]] }),
  ogonem: k(.62, .3, { root: [[0], [.25, 0, .7, .08, 0, 0, -.1], [.5, 0, -2.4, -.1, 0, .06, .2], [.72, 0, -4.6, 0, 0, 0, .1], [1, 0, -TAU, 0]], ogon: [[0], [.25, 0, -.7, 0], [.5, 0, 1, 0], [1]] }),
  tarcza: k(.75, .16, { root: [[0], [.22, -.05, 0, 0, 0, -.07, -.06, 1.05, .93, 1.05], [.7, -.03, 0, 0, 0, -.05, -.04], [1]], tulow: [[0], [.22, .12, .35, 0], [.7, .12, .35, 0], [1]], ramieL: [[0], [.22, -1.5, 0, .25], [.7, -1.45, 0, .25], [1]], przedL: [[0], [.22, -.9, 0, 0], [.7, -.9, 0, 0], [1]], ramieR: [[0], [.22, .5, 0, -.35], [.7, .5, 0, -.35], [1]], glowa: [[0], [.22, .12, -.2, 0], [.7, .12, -.2, 0], [1]] }),
  unik: k(.45, .15, { root: [[0], [.35, 0, .2, .38, -.75, -.06, -.1, .96, .96, .96], [.6, 0, .1, .15, -.4, .1, 0], [1]], tulow: [[0], [.35, -.1, -.4, .15], [1]] }),
  upadek: k(.95, .5, { root: [[0], [.18, -.3, 0, 0, 0, .1, -.12], [.5, .1, .2, .1, 0, -.18, 0], [.8, 1.42, .2, .12, 0, .16, .3], [.88, 1.3, .2, .12, 0, .2, .3], [1, 1.42, .2, .12, 0, .16, .3]], ramieL: [[0], [.4, -1.2, 0, 1], [1, -2.6, 0, .7]], ramieR: [[0], [.4, -1.2, 0, -1], [1, -2.6, 0, -.7]], glowa: [[0], [.18, -.4, 0, 0], [1, .3, .2, 0]] }),
  drgawki: k(.6, .1, { root: Array.from({ length: 9 }, (_, i) => [i / 8, 0, 0, i % 8 ? (i % 2 ? .13 : -.13) : 0, 0, i % 2 ? .05 : 0, 0]), ramieL: [[0], [.2, -.8, 0, 1.4], [.8, -.8, 0, 1.4], [1]], ramieR: [[0], [.2, -.8, 0, -1.4], [.8, -.8, 0, -1.4], [1]] }),
  pada: k(.8, .4, { root: [[0], [.16, -.28, 0, .1, 0, .14, -.18, .9, 1.12, .9], [.5, -1.05, .5, .3, 0, .3, -.4], [.74, -1.5, .7, .1, 0, .12, -.55, 1.12, .85, 1.12], [1, -1.5, .7, .1, 0, .12, -.55]], ramieL: [[0], [.4, -2.4, 0, .9], [1, -2.8, 0, 1]], ramieR: [[0], [.4, -2.4, 0, -.9], [1, -2.8, 0, -1]], szczeka: [[0], [.2, .8, 0, 0], [1, .4, 0, 0]], glowa: [[0], [.2, -.5, 0, 0], [1, .3, .3, 0]] }) };
const T1 = new V3(), T2 = new V3();
export class Aktor {
  /* st: stopy na ziemi, h, w: ile miejsca (jednostki świata), patrz: na kogo */
  constructor(rig, st, h, w, ry) { this.rig = rig; this.o = new THREE.Group(); this.r = new THREE.Group(); this.o.add(this.r); this.r.add(rig.o); this.r.rotation.order = 'YXZ'; const bb = rig.m.geometry.boundingBox, sk = rig.u?.sk || 1, mh = rig.wys * sk, mw = Math.min(bb.max.x - bb.min.x, 2.4) * sk; this.sk = Math.min(h / mh, w * 1.12 / mw); this.h = mh * this.sk; this.w = mw * this.sk; this.o.position.copy(st); this.r.rotation.y = this.ry = ry; this.o.scale.setScalar(this.sk); this.pr = 0; this.p = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1 }; this.zyje = true; this.st = {}; this.cz = Math.random(); W.S.add(this.o); }
  get skala() { return clamp(this.h / 1.75, .7, 1.9); }
  /* środek tułowia; dod: przesunięcie w ułamkach wysokości */
  srodek(y = .5, dod = 0) { const v = new V3(this.p.x, this.p.y, this.p.z).add(this.o.position); v.y += this.h * y; if (dod) v.addScaledVector(this.przod(), dod * this.w); return v; }
  przod() { return new V3(S(this.ry), 0, Math.cos(this.ry)); }
  kosc(n, dz = 0, dy = 0) { const b = this.rig.k[n]; if (!b) return null; b.updateWorldMatrix(true, false); return new V3(0, dy, dz).applyMatrix4(b.matrixWorld); }
  reka(d = 1) { const v = this.kosc('dlonR', .1) || this.srodek(.6, .35); return v.addScaledVector(this.przod(), .25 * d * this.skala); }
  paszcza() { return (this.kosc('szczeka', .15) || this.kosc('oczy', .1) || this.srodek(.6, .3)).addScaledVector(this.przod(), .12 * this.h); }
  /* klip tak, by chwila uderzenia wypadła po ms */
  graj(n, ms = 200, trzymaj) { const c = typeof n === 'string' ? KL[n] || KL[this.rig.u?.atak] || KL.skok : n; if (!c || !this.zyje && !trzymaj) return; this.rig.graj(c, { szybko: Math.max(.6, (c.ud || c.czas * .4) * 1000 / ms), trzymaj }); }
  atak(ms = 200) { this.graj(this.rig.u?.atak || 'skok', ms); }
  /* klatki: [u, {x,y,z,rx,ry,rz,sx,sy}] w jednostkach świata i radianach; brakujące pola wracają do zera */
  ruch(ms, kl, e = gladko) { const z = ++this.pr, st = { ...this.p }, wz = (o, n) => o[n] ?? (n[0] === 's' ? 1 : 0); return tw(ms, u => { if (this.pr !== z) return; let i = 0; while (i < kl.length - 1 && kl[i + 1][0] <= u) i++; const a = i || u >= kl[0][0] ? kl[i] : [0, st], b = i || u >= kl[0][0] ? kl[Math.min(i + 1, kl.length - 1)] : kl[0], q = b[0] === a[0] ? 1 : (u - a[0]) / (b[0] - a[0]), v = (b[2] || e)(clamp(q)), A0 = a[1] === 0 ? st : a[1]; for (const n in this.p) this.p[n] = lerp(wz(A0, n), wz(b[1], n), v); if (u >= 1) for (const n in this.p) this.p[n] = n[0] === 's' ? 1 : 0; }); }
  /* skok do celu: ile drogi, t całość, traf ułamek uderzenia; obiecuje chwilę uderzenia */
  doskok(kto, { ile = .7, t = 520, traf = .48, wys = .25, cof = .3, rz = 0, rx = .25, obr = 0, klip = null, zn = 0 } = {}) { const c = kto.srodek(0), d = T1.subVectors(c, this.o.position); d.y = 0; const L = d.length(), n = d.clone().normalize(), ile2 = Math.max(.2, L * ile), D = { x: n.x * ile2, z: n.z * ile2 }, C0 = { x: -n.x * cof, z: -n.z * cof }, m = 1; if (X.spokoj) { ile *= .5; } if (klip !== 0) this.graj(klip || this.rig.u?.atak || 'skok', t * traf);
    this.ruch(t, [[0, 0], [traf * .42, { ...C0, sx: 1.1, sy: .88, rx: -rx * .5 }], [traf * .75, { x: lerp(C0.x, D.x, .6), z: lerp(C0.z, D.z, .6), y: wys, sx: .92, sy: 1.12, rx, rz: rz * .5, ry: obr * .6 }, E.we], [traf, { ...D, sx: 1.14, sy: .88, rx: rx * 1.2, rz, ry: obr }], [Math.min(.9, traf + .14), { x: D.x * .92, z: D.z * .92, rx: rx * .4, ry: obr }], [1, { ry: obr ? Math.sign(obr) * TAU * Math.round(Math.abs(obr) / TAU) : 0 }]]); const F = X.F, p = this.o.position; tw(t * traf * .4, (v, u) => { if (u >= 1 && !zn) F.kurz(p.x, .03, p.z, 6, this.skala * .7); }); return cz(t * traf); }
  odskok(sila = .5, bok = 0) { const f = this.przod(), s = sila * this.skala; this.ruch(320, [[.18, { x: -f.x * s + bok, z: -f.z * s, rx: -.16 * sila, sx: .9, sy: 1.08 }, E.wy], [.45, { x: -f.x * s * .7 + bok * .6, z: -f.z * s * .7, sx: 1.06, sy: .95 }], [1, {}]]); }
  zgniot(ms = 260, sx = 1.2, sy = .8) { this.ruch(ms, [[.25, { sx, sy }, E.wy], [.6, { sx: 1 - (sx - 1) * .4, sy: 1 + (1 - sy) * .4 }], [1, {}]]); }
  traf(sila = .5, kol = '#ffffff', jak = .5) { this.rig.blysk(kol, jak); if (this.zyje) this.graj('traf', 70); this.odskok(sila); }
  krok(dt, bez) { const r = this.r, p = this.p; r.position.set(p.x, p.y, p.z).divideScalar(this.sk); r.rotation.set(p.rx, this.ry + p.ry, p.rz); r.scale.set(p.sx, p.sy, p.sx); this.rig.tempo = this.st.ogl ? .25 : 1; this.rig.krok(dt); }
  usun() { this.pr++; this.o.removeFromParent(); this.rig.usun(); }
}
export { postac };

/* Warsztat modeli: bryły składane z kodu, scalane w jedną siatkę (1 rysowanie na model),
   z cieniem zakamarków liczonym na wokselach i szkieletem o miękkich zgięciach. */
import * as THREE from 'three';
const V = THREE.Vector3, TMP = new V(), C1 = new THREE.Color(), C2 = new THREE.Color();
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, gladko = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const losuj = z => () => { let t = z = z + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* szczegółowość: mniej trójkątów dla rzeczy oglądanych z daleka */
export const DET = { x: 1 }; const dt_ = (n, m = 6) => Math.max(m, Math.round(n * DET.x));
/* ---- bryły ---- */
function klocek(w, h, d, r = .05, s = 2) { // prostopadłościan z zaokrąglonymi krawędziami
  if (DET.x < .9) s = 1; r = Math.min(r, w / 2, h / 2, d / 2); const g = new THREE.BoxGeometry(1, 1, 1, ...[w, h, d].map(x => Math.min(12, Math.max(1, Math.ceil(x / (DET.x < .9 ? .85 : .3))) + 2 * s))), p = g.attributes.position, n = g.attributes.normal, D = [w, h, d], N = [g.parameters.widthSegments, g.parameters.heightSegments, g.parameters.depthSegments], a = [0, 0, 0], c = [0, 0, 0];
  const os = (u, k) => { const i = Math.round((u + .5) * N[k]), H = D[k] / 2, m = N[k] - 2 * s; if (i <= s) return -H + r * (1 - Math.cos(i / s * Math.PI / 2)) ; if (i >= N[k] - s) return H - r * (1 - Math.cos((N[k] - i) / s * Math.PI / 2)); return -H + r + (D[k] - 2 * r) * (i - s) / (m || 1); };
  for (let i = 0; i < p.count; i++) { a[0] = os(p.getX(i), 0); a[1] = os(p.getY(i), 1); a[2] = os(p.getZ(i), 2); let L = 0; for (let k = 0; k < 3; k++) { const m = D[k] / 2 - r; c[k] = clamp(a[k], -m, m); a[k] -= c[k]; L += a[k] * a[k]; }
    if (L > 1e-9) { L = Math.sqrt(L); n.setXYZ(i, a[0] / L, a[1] / L, a[2] / L); p.setXYZ(i, c[0] + a[0] / L * r, c[1] + a[1] / L * r, c[2] + a[2] / L * r); } else p.setXYZ(i, c[0], c[1], c[2]); } return g;
}
export function rura(pkt, pr, ile = 10, kr = 16, zamk = true) { // rura o zmiennej grubości po krzywej
  ile = dt_(ile, 5); if (kr > 4) kr = dt_(kr, 4); const K = new THREE.CatmullRomCurve3(pkt.map(p => new V(...p))), R = Array.isArray(pr) ? pr : [pr, pr], P = [], N = [], I = [], F = K.computeFrenetFrames(kr, false), rr = t => { const x = t * (R.length - 1), i = Math.min(R.length - 2, x | 0); return lerp(R[i], R[i + 1], gladko(x - i)); };
  const n = zamk ? 2 : 0, rz = []; for (let i = 0; i <= kr; i++) rz.push([i / kr, 1, 0]);
  if (zamk) { rz.unshift([0, .7, -.7]); rz.unshift([0, 0, -1]); rz.push([1, .7, .7], [1, 0, 1]); }
  for (const [t, sk, os] of rz) { const c = K.getPointAt(t), i = Math.round(t * kr), a = F.normals[i], b = F.binormals[i], T = F.tangents[i], q = rr(t); for (let j = 0; j <= ile; j++) { const f = j / ile * TAU, x = Math.cos(f), y = Math.sin(f), nx = a.x * x + b.x * y, ny = a.y * x + b.y * y, nz = a.z * x + b.z * y, o = os * q * .72; P.push(c.x + nx * q * sk + T.x * o, c.y + ny * q * sk + T.y * o, c.z + nz * q * sk + T.z * o); const m = new V(nx * sk + T.x * os, ny * sk + T.y * os, nz * sk + T.z * os).normalize(); N.push(m.x, m.y, m.z); } }
  for (let i = 0; i < rz.length - 1; i++) for (let j = 0; j < ile; j++) { const a = i * (ile + 1) + j, b = a + ile + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function wytocz(pr, seg = 20) { seg = seg > 8 ? dt_(seg, 8) : seg; const q = []; for (let i = 0; i < pr.length; i++) q.push(new THREE.Vector2(...pr[i])); return new THREE.LatheGeometry(q, seg); }
function wytnij(pkt, gl, faza = .03, seg = 2) { // kształt z punktów [x,y] lub [x,y,cx,cy]
  const s = new THREE.Shape(); pkt.forEach((p, i) => i ? p.length > 2 ? s.quadraticCurveTo(p[2], p[3], p[0], p[1]) : s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, gl - 2 * faza), bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: seg, curveSegments: DET.x < .9 ? 4 : 8 }); g.translate(0, 0, -gl / 2 + faza); return g;
}

class Czesc {
  constructor(g, B) { this.g = g; this.B = B; this.c = ['#fff', null]; this.m = [.75, 0, 0]; this.b = B.akt; this.w = null; this.grad = 1; }
  r(x = 0, y = 0, z = 0) { this.g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z))); return this; }
  s(x, y = x, z = x) { this.g.applyMatrix4(new THREE.Matrix4().makeScale(x, y, z)); return this; }
  p(x = 0, y = 0, z = 0) { this.g.translate(x, y, z); return this; }
  k(a, b = null) { this.c = [a, b]; return this; }              // kolor; drugi = kolor u dołu
  mat(sz = .75, me = 0, sw = 0) { this.m = [sz, me, sw]; return this; } // szorstkość, metal, świecenie
  met(sz = .3) { this.m = [sz, .85, 0]; return this; }
  na(b, b2 = null, f = null) { this.b = b; if (b2) this.w = [b2, f]; return this; } // kość; f(x,y,z) = udział drugiej kości
  zgnij(f) { const p = this.g.attributes.position; for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...q); } this.g.computeVertexNormals(); return this; }
  lustro() { // kopia po drugiej stronie (x → -x), kości L ↔ R
    const g = this.g.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } const I = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I);
    const q = new Czesc(g, this.B), z = b => b && (b.endsWith('L') ? b.slice(0, -1) + 'R' : b.endsWith('R') ? b.slice(0, -1) + 'L' : b), f = this.w?.[1]; q.c = this.c; q.m = this.m; q.b = z(this.b); q.w = this.w && [z(this.w[0]), (x, y, zz) => f(-x, y, zz)]; this.B.cz.push(q); return this;
  }
}
export class Budowa {
  constructor() { this.cz = []; this.kosci = []; this.akt = null; }
  kosc(n, x, y, z, rodzic = null) { this.kosci.push({ n, p: [x, y, z], rodzic }); this.akt ??= n; return this; } // położenie w świecie modelu
  _(g) { const c = new Czesc(g, this); this.cz.push(c); return c; }
  klocek(w, h, d, r, s) { return this._(klocek(w, h, d, r, s)); }
  kula(r = .5, a = 18, b = 13) { return this._(new THREE.SphereGeometry(r, dt_(a), dt_(b, 5))); }
  pol(r = .5, a = 20, b = 9, k = Math.PI / 2) { return this._(new THREE.SphereGeometry(r, dt_(a), dt_(b, 4), 0, TAU, 0, k)); }
  walec(r1, r2, h, a = 20, f = .025) { f = Math.min(f, h / 2.1, Math.max(r1, r2) / 2); return this._(wytocz([[0, -h / 2], [Math.max(0, r2 - f), -h / 2], [r2, -h / 2 + f], [lerp(r2, r1, .5), 0], [r1, h / 2 - f], [Math.max(0, r1 - f), h / 2], [0, h / 2]], a)); }
  kapsula(r, h, a = 12) { return this._(new THREE.CapsuleGeometry(r, h, DET.x < .9 ? 3 : 5, dt_(a))); }
  stozek(r, h, a = 16) { return this._(wytocz([[0, 0], [r * .92, 0], [r, .02], [r * .5, h * .5], [.012, h], [0, h]], a)); }
  obr(r, g, a = 24, b = 10, k = TAU) { return this._(new THREE.TorusGeometry(r, g, dt_(b, 5), a > 8 ? dt_(a, 8) : a, k)); }
  wytocz(p, a) { return this._(wytocz(p, a)); }
  rura(p, r, i, k, z) { return this._(rura(p, r, i, k, z)); }
  wytnij(p, g, f, s) { return this._(wytnij(p, g, f, s)); }
  geo(g) { return this._(g); }

  zloz({ ziemia = true, ao = 1, siatka = 44 } = {}) {
    let nv = 0, ni = 0; for (const c of this.cz) { if (!c.g.index) c.g.setIndex(Array.from({ length: c.g.attributes.position.count }, (_, i) => i)); nv += c.g.attributes.position.count; ni += c.g.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), M = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), SI = new Uint8Array(nv * 4), SW = new Float32Array(nv * 4), ki = Object.fromEntries(this.kosci.map((k, i) => [k.n, i])); let v = 0, q = 0;
    for (const c of this.cz) { const p = c.g.attributes.position, n = c.g.attributes.normal, ix = c.g.index; C1.set(c.c[0]); C2.set(c.c[1] || c.c[0]); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } const H = y1 - y0 || 1, b = ki[c.b] ?? 0, b2 = c.w ? ki[c.w[0]] ?? 0 : 0;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), j = v + i, t = (y - y0) / H; P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z; TMP.set(n.getX(i), n.getY(i), n.getZ(i)).normalize(); N[j * 3] = TMP.x; N[j * 3 + 1] = TMP.y; N[j * 3 + 2] = TMP.z; K[j * 3] = lerp(C2.r, C1.r, t); K[j * 3 + 1] = lerp(C2.g, C1.g, t); K[j * 3 + 2] = lerp(C2.b, C1.b, t); M.set(c.m, j * 3); const w = c.w ? clamp(c.w[1](x, y, z)) : 0; SI[j * 4] = b; SI[j * 4 + 1] = b2; SW[j * 4] = 1 - w; SW[j * 4 + 1] = w; }
      for (let i = 0; i < ix.count; i++) I[q++] = ix.getX(i) + v; v += p.count; c.g.dispose(); }
    if (ao) cieniuj(P, N, K, I, ziemia, ao, siatka);
    for (let i = 0; i < P.length; i += 3) { const z = .91 + .18 * szumJ(P[i] * 5.3, P[i + 1] * 5.3, P[i + 2] * 5.3); K[i] *= z; K[i + 1] *= z; K[i + 2] *= z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('rme', new THREE.BufferAttribute(M, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (this.kosci.length) { g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); g.kosci = this.kosci; } g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const HS = new Float32Array(4096); { const l = losuj(77); for (let i = 0; i < 4096; i++) HS[i] = l(); } const hs = (x, y, z) => HS[(x * 73 + y * 179 + z * 283) & 4095];
function szumJ(x, y, z) { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = gladko(x - a), v = gladko(y - b), w = gladko(z - c); return lerp(lerp(lerp(hs(a, b, c), hs(a + 1, b, c), u), lerp(hs(a, b + 1, c), hs(a + 1, b + 1, c), u), v), lerp(lerp(hs(a, b, c + 1), hs(a + 1, b, c + 1), u), lerp(hs(a, b + 1, c + 1), hs(a + 1, b + 1, c + 1), u), v), w); }
/* cień zakamarków: bryła na kratkach, z każdego wierzchołka kilkanaście krótkich promieni */
const PROM = []; for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 16 * 2, r = Math.sqrt(1 - y * y), f = i * 2.39996; PROM.push([Math.cos(f) * r, y, Math.sin(f) * r]); }
function cieniuj(P, N, K, I, ziemia, sila, S) {
  let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < a[k]) a[k] = P[i]; if (P[i] > b[k]) b[k] = P[i]; }
  const h = Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / S, D = [0, 1, 2].map(k => Math.ceil((b[k] - a[k]) / h) + 3), G = new Uint8Array(D[0] * D[1] * D[2]), o = a.map(x => x - h * 1.5), ix = (x, y, z) => ((z - o[2]) / h | 0) * D[0] * D[1] + ((y - o[1]) / h | 0) * D[0] + ((x - o[0]) / h | 0);
  for (let i = 0; i < I.length; i += 3) { const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, L = Math.max(Math.hypot(P[A] - P[B], P[A + 1] - P[B + 1], P[A + 2] - P[B + 2]), Math.hypot(P[A] - P[C], P[A + 1] - P[C + 1], P[A + 2] - P[C + 2])), n = Math.min(24, Math.ceil(L / h * 1.2)); for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const s = u / (n || 1), t = w / (n || 1), r = 1 - s - t; G[ix(P[A] * r + P[B] * s + P[C] * t, P[A + 1] * r + P[B + 1] * s + P[C + 1] * t, P[A + 2] * r + P[B + 2] * s + P[C + 2] * t)] = 1; } }
  for (let i = 0; i < P.length; i += 3) { const nx = N[i], ny = N[i + 1], nz = N[i + 2]; let s = 0, w = 0; for (const [x, y, z] of PROM) { const d = x * nx + y * ny + z * nz; if (d < .15) continue; w += d; for (let k = 2; k < 9; k++) { const q = h * (k + .3), X = P[i] + nx * h * .8 + x * q, Y = P[i + 1] + ny * h * .8 + y * q, Z = P[i + 2] + nz * h * .8 + z * q; if (ziemia && Y < 0) { s += d * (1 - k / 11) * .8; break; } if (X < o[0] || Y < o[1] || Z < o[2] || X >= o[0] + D[0] * h || Y >= o[1] + D[1] * h || Z >= o[2] + D[2] * h) break; if (G[ix(X, Y, Z)]) { s += d * (1 - k / 11); break; } } }
    const c = 1 - clamp(s / (w || 1) * 1.05) * .72 * sila; K[i] *= c * (c * .12 + .88); K[i + 1] *= c * (c * .2 + .8) ; K[i + 2] *= lerp(c, 1, .12); }
}

/* ---- wspólny materiał: kolory z wierzchołków, połysk na wierzchołek, malarski szum, jasna krawędź, błysk trafienia, rozpływanie ---- */
export const SWIAT = { uCzas: { value: 0 }, uKraw: { value: new THREE.Color('#cfeaff') }, uKrawS: { value: .35 } };
const SZUM = `float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float szum(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function material({ wlasny = false, wiatr = 0, zjawa = 0, flaga = 0, mapa = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, map: mapa, side: flaga ? THREE.DoubleSide : THREE.FrontSide }); m.u = { uBlysk: { value: 0 }, uBlyskK: { value: new THREE.Color('#fff') }, uZnik: { value: 0 }, uOdc: { value: new THREE.Color('#fff') }, uZj: { value: zjawa } };
  if (zjawa) { m.transparent = true; m.depthWrite = true; }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.u, SWIAT);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 rme;varying vec3 vRme;varying vec3 vOb;uniform float uCzas;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRme=rme;vOb=position;${wiatr ? `{float w=max(0.,position.y)*${wiatr.toFixed(3)};
      #ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;\n#else\nvec3 ip=modelMatrix[3].xyz;\n#endif
      transformed.x+=sin(uCzas*1.6+ip.x*.7+ip.z*.5+position.y*.6)*w;transformed.z+=cos(uCzas*1.2+ip.x*.5)*w*.6;transformed.y+=sin(uCzas*3.+position.x*3.+ip.z)*w*.25*length(position.xz);}` : ''}${flaga ? `{float a=position.x;transformed.z+=sin(a*${flaga.toFixed(2)}-uCzas*6.5+position.y*1.5+modelMatrix[3].x)*.13*a;transformed.y+=sin(a*3.-uCzas*4.)*.04*a;}` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRme;varying vec3 vOb;uniform float uBlysk,uZnik,uKrawS,uZj,uCzas;uniform vec3 uBlyskK,uKraw,uOdc;${SZUM}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=uOdc;if(uZnik>0.){float q=szum(vOb*9.)*.75+szum(vOb*23.)*.25;if(q<uZnik*1.1-.05)discard;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vRme.x,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRme.y;')
      .replace('#include <emissivemap_fragment>', `float kr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vRme.z+uKraw*kr*uKrawS*(.35+.65*clamp(normal.y*.6+.5,0.,1.))*(.25+diffuseColor.rgb);
      if(uZnik>0.){float q=szum(vOb*9.)*.75+szum(vOb*23.)*.25;totalEmissiveRadiance+=uBlyskK*smoothstep(.1,0.,q-(uZnik*1.1-.05))*3.*step(.001,uZnik);}`)
      .replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,uBlyskK,uBlysk);${zjawa ? 'diffuseColor.a=uZj*(.45+.75*kr+.1*sin(uCzas*3.+vOb.y*8.));' : ''}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `sip${wiatr}|${zjawa ? 1 : 0}|${flaga}`; return m;
}
export const MAT = {}; export const wsp = (k = 'stale', o) => MAT[k] ||= material(o);
export function siatkaM(geo, mat = wsp()) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }

/* ---- szkielet i animacja ---- */
const GLEB = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
export class Rig {
  constructor(geo, { zjawa = 0 } = {}) {
    this.mat = material({ zjawa }); this.m = new THREE.SkinnedMesh(geo, this.mat); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.o = new THREE.Group(); this.o.add(this.m); if (zjawa) this.gl = new THREE.SkinnedMesh(geo, GLEB); this.k = {}; const L = [], mapa = Object.fromEntries(geo.kosci.map(k => [k.n, k]));
    for (const d of geo.kosci) { const b = new THREE.Bone(); b.name = d.n; const r = d.rodzic ? mapa[d.rodzic].p : [0, 0, 0]; b.position.set(d.p[0] - r[0], d.p[1] - r[1], d.p[2] - r[2]); b.p0 = b.position.clone(); b.rotation.order = 'YXZ'; (d.rodzic ? this.k[d.rodzic] : this.m).add(b); this.k[d.n] = b; L.push(b); }
    this.m.updateMatrixWorld(true); this.m.bind(new THREE.Skeleton(L)); if (this.gl) { this.gl.frustumCulled = false; this.gl.renderOrder = -1; this.m.add(this.gl); this.gl.bind(this.m.skeleton, this.m.bindMatrix); } this.L = L; this.cz = Math.random() * 9; this.klip = null; this.petla = 'stoi'; this.mieszP = 0; this.tempo = 1; this.spr = {}; this.mrug = 2 + Math.random() * 3; this.stary = {}; this.n = Object.keys(this.k);
  }
  graj(klip, o = {}) { return new Promise(ok => { const st = this.klip; if (st) { if (st.na && !st.nad) { st.nad = true; st.na(); } st.ok(); } this.klip = { ...klip, t: 0, sz: o.szybko || 1, ok, na: o.uderz, nad: false, trzymaj: o.trzymaj }; }); }
  krok(dt) {
    this.cz += dt * this.tempo; const t = this.cz, poza = {}; const dod = (b, a, w = 1) => { const p = poza[b] ||= [0, 0, 0, 0, 0, 0, 1, 1, 1]; for (let i = 0; i < 6; i++) p[i] += (a[i] || 0) * w; if (a[6] !== undefined) for (let i = 6; i < 9; i++) p[i] *= 1 + ((a[i] ?? 1) - 1) * w; };
    let wk = 0; if (this.klip) { const c = this.klip; c.t += dt * c.sz; const u = c.t / c.czas; if (c.na && !c.nad && c.t >= (c.ud ?? c.czas * .5)) { c.nad = true; c.na(); } wk = Math.min(1, c.t / .07) * (c.trzymaj ? 1 : Math.min(1, Math.max(0, c.czas - c.t) / .16)); const q = Math.min(1, u); for (const b in c.sl) dod(b, probka(c.sl[b], q), wk); if (u >= 1 && !c.trzymaj) { this.klip = null; c.ok(); } else if (u >= 1 && c.ok) { c.ok(); } }
    const pet = (this.petle || PETLE)[this.petla] || PETLE[this.petla]; if (pet) pet(t, (b, a) => dod(b, a, 1 - wk * .75), this);
    for (const n of this.n) { const b = this.k[n], p = poza[n]; if (!p) { b.rotation.set(0, 0, 0); b.position.copy(b.p0); b.scale.set(1, 1, 1); continue; } b.rotation.set(p[0], p[1], p[2]); b.position.set(b.p0.x + p[3], b.p0.y + p[4], b.p0.z + p[5]); b.scale.set(p[6], p[7], p[8]); }
    if (this.k.oczy) { this.mrug -= dt; if (this.mrug < 0) this.mrug = 1.5 + Math.random() * 4; this.k.oczy.scale.y = this.mrug < .12 ? .12 : 1; }
    this.sprezyny(dt); if (this.mat.u.uBlysk.value > 0) this.mat.u.uBlysk.value = Math.max(0, this.mat.u.uBlysk.value - dt * 5);
  }
  /* miękkie części (kość zaczynająca się na "s_") gonią ruch modelu */
  sprezyny(dt) { if (dt <= 0) return; const T = this.k.tulow || this.k.root; if (!T) return; const p = T.getWorldPosition(TMP), v = this.stary; if (v.x !== undefined) { const d = Math.min(dt, .033), ax = clamp((p.x - v.x) / dt, -6, 6), ay = clamp((p.y - v.y) / dt, -6, 6), az = clamp((p.z - v.z) / dt, -6, 6), ry = this.o.rotation.y, lx = ax * Math.cos(ry) - az * Math.sin(ry), lz = ax * Math.sin(ry) + az * Math.cos(ry);
      for (const n of this.n) if (n[0] === 's' && n[1] === '_') { const s = this.spr[n] ||= { x: 0, z: 0, vx: 0, vz: 0 }, cx = clamp(-lz * .16 + ay * .1, -1, 1), cz = clamp(lx * .16, -1, 1); s.vx += ((cx - s.x) * 130 - s.vx * 9) * d; s.vz += ((cz - s.z) * 130 - s.vz * 9) * d; s.x += s.vx * d; s.z += s.vz * d; this.k[n].rotation.x += s.x; this.k[n].rotation.z += s.z; } } v.x = p.x; v.y = p.y; v.z = p.z; }
  blysk(k = '#fff', s = .85) { this.mat.u.uBlyskK.value.set(k); this.mat.u.uBlysk.value = s; }
  usun() { this.o.removeFromParent(); this.mat.dispose(); this.m.skeleton.dispose(); }
}
/* klatki: [t, rx, ry, rz, px, py, pz, sx, sy, sz] */
export function probka(K, t) { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = a === b ? 0 : (t - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u), o = []; for (let j = 0; j < 9; j++) { const z = j > 5 ? 1 : 0; o.push(lerp(a[j + 1] ?? z, b[j + 1] ?? z, e)); } return o; }
const S = Math.sin, Co = Math.cos;
export const PETLE = {
  stoi(t, d) { const o = S(t * 2.1); d('root', [0, 0, S(t * 1.05) * .02, 0, 0, 0]); d('biodra', [0, 0, 0, 0, o * .012 - .012, 0]); d('tulow', [.02 + o * .025, S(t * .9) * .05, 0, 0, 0, 0, 1 + o * .012, 1 - o * .008, 1 + o * .02]); d('glowa', [-o * .03, S(t * .7) * .16, S(t * 1.3) * .03]); d('ramieL', [.08 + o * .04, 0, .16 + o * .03]); d('ramieR', [-.1 - o * .04, 0, -.16 - o * .03]); d('przedL', [-.35 - o * .05, 0, 0]); d('przedR', [-.55 + o * .05, 0, 0]); d('udoL', [.0, .1, .05]); d('udoR', [0, -.1, -.05]); d('ogon', [S(t * 1.7) * .1, S(t * 2.3) * .3, 0]); },
  idzie(t, d) { const f = t * 9, s = S(f), c = Co(f); d('biodra', [.06, 0, s * .06, 0, Math.abs(c) * .07 - .02, 0]); d('tulow', [.1, s * .16, 0]); d('glowa', [-.08, -s * .1, 0]); d('udoL', [-s * .85, 0, 0]); d('udoR', [s * .85, 0, 0]); d('goleL', [Math.max(0, c) * 1.1, 0, 0]); d('goleR', [Math.max(0, -c) * 1.1, 0, 0]); d('ramieL', [s * .7, 0, .15]); d('ramieR', [-s * .7, 0, -.15]); d('przedL', [-.5, 0, 0]); d('przedR', [-.6, 0, 0]); d('ogon', [0, s * .4, 0]); },
  ogl(t, d) { d('tulow', [.35, 0, S(t * 2) * .12]); d('glowa', [.35, S(t * 2.4) * .3, S(t * 2) * .25]); d('ramieL', [.2, 0, .1]); d('ramieR', [.2, 0, -.1]); },
  wladca(t, d) { PETLE.stoi(t, d); d('ramieR', [-.2, 0, -.1]); }
};
const kl = (czas, ud, sl) => ({ czas, ud, sl });
export const KLIPY = {
  ciecie: kl(.62, .27, { root: [[0], [.25, 0, 0, 0, 0, 0, -.12], [.45, .1, 0, 0, 0, .02, .28], [1]], tulow: [[0], [.25, -.15, -.7, 0], [.45, .25, .75, 0], [.7, .2, .55, 0], [1]], glowa: [[0], [.25, 0, .5, 0], [.45, 0, -.45, 0], [1]], ramieR: [[0], [.25, -2.5, 0, -.9], [.45, -.7, .3, .8], [.7, -.4, .2, .7], [1]], przedR: [[0], [.25, -1, 0, 0], [.45, -.1, 0, 0], [1]], ramieL: [[0], [.25, .5, 0, .5], [.45, -.5, 0, .7], [1]], udoL: [[0], [.45, -.6, 0, 0], [1]], udoR: [[0], [.45, .5, 0, 0], [1]] }),
  pchniecie: kl(.52, .22, { root: [[0], [.25, -.08, 0, 0, 0, 0, -.16], [.42, .15, 0, 0, 0, 0, .4], [1]], tulow: [[0], [.25, 0, -.6, 0], [.42, .2, .5, 0], [1]], ramieR: [[0], [.25, .5, 0, -.3], [.42, -1.55, 0, 0], [.65, -1.5, 0, 0], [1]], przedR: [[0], [.25, -1.9, 0, 0], [.42, .4, 0, 0], [1]], udoL: [[0], [.42, -.9, 0, 0], [1]], udoR: [[0], [.42, .6, 0, 0], [1]], ramieL: [[0], [.42, .8, 0, .5], [1]] }),
  mlot: kl(.8, .42, { root: [[0], [.35, -.12, 0, 0, 0, .05, -.1], [.53, .22, 0, 0, 0, -.03, .22], [.7, .2, 0, 0, 0, -.03, .2], [1]], tulow: [[0], [.35, -.45, 0, 0], [.53, .7, 0, 0], [.72, .6, 0, 0], [1]], glowa: [[0], [.35, .3, 0, 0], [.53, -.3, 0, 0], [1]], ramieR: [[0], [.35, -2.9, 0, -.15], [.53, -.6, 0, .15], [.72, -.5, 0, .15], [1]], ramieL: [[0], [.35, -2.8, 0, .15], [.53, -.6, 0, -.15], [.72, -.5, 0, -.15], [1]], przedR: [[0], [.35, -.9, 0, 0], [.53, .3, 0, 0], [1]], przedL: [[0], [.35, -.9, 0, 0], [.53, .3, 0, 0], [1]] }),
  strzal: kl(.7, .3, { root: [[0], [.4, 0], [.46, -.12, 0, 0, 0, 0, -.18], [1]], tulow: [[0], [.25, .05, -.25, 0], [.42, .05, -.25, 0], [.47, -.3, -.25, 0], [1]], glowa: [[0], [.25, .05, .25, .1], [.47, -.1, .2, 0], [1]], ramieR: [[0], [.25, -1.55, .15, .1], [.42, -1.55, .15, .1], [.48, -2.1, .15, .1], [.7, -1.6, .1, 0], [1]], przedR: [[0], [.25, .45, 0, 0], [.7, .35, 0, 0], [1]], ramieL: [[0], [.25, -1.2, -.4, 0], [.7, -1, -.3, 0], [1]] }),
  rzut: kl(.7, .32, { root: [[0], [.3, -.1, 0, 0, 0, 0, -.1], [.46, .1, 0, 0, 0, .06, .15], [1]], tulow: [[0], [.3, -.3, -.6, 0], [.46, .4, .5, 0], [1]], ramieR: [[0], [.3, -3, 0, -.5], [.46, -1, 0, .2], [1]], przedR: [[0], [.3, -1.1, 0, 0], [.46, 0, 0, 0], [1]], ramieL: [[0], [.3, -1, 0, .6], [.46, .4, 0, .4], [1]] }),
  ugryz: kl(.6, .27, { root: [[0], [.28, -.18, 0, 0, 0, 0, -.18, 1.08, .92, .95], [.45, .25, 0, 0, 0, .1, .42, .92, 1.05, 1.12], [.62, .1, 0, 0, 0, 0, .3, 1.08, .92, 1], [1]], glowa: [[0], [.28, -.5, 0, 0], [.45, .35, 0, 0], [1]], szczeka: [[0], [.28, .75, 0, 0], [.4, .8, 0, 0], [.48, 0, 0, 0], [1]], ramieL: [[0], [.28, -1.4, 0, .6], [.45, -.6, 0, -.2], [1]], ramieR: [[0], [.28, -1.4, 0, -.6], [.45, -.6, 0, .2], [1]], ogon: [[0], [.3, .3, 0, 0], [.45, -.4, 0, 0], [1]] }),
  skok: kl(.75, .42, { root: [[0], [.22, 0, 0, 0, 0, -.05, -.05, 1.15, .75, 1.15], [.42, -.2, 0, 0, 0, .7, .1, .9, 1.15, .9], [.56, .15, 0, 0, 0, 0, .3, 1.25, .72, 1.25], [.72, 0, 0, 0, 0, 0, .2, .96, 1.05, .96], [1]], ramieL: [[0], [.42, -2.6, 0, .5], [.56, -.5, 0, .3], [1]], ramieR: [[0], [.42, -2.6, 0, -.5], [.56, -.5, 0, -.3], [1]], udoL: [[0], [.42, -1, 0, 0], [.56, 0], [1]], udoR: [[0], [.42, -1, 0, 0], [.56, 0], [1]], goleL: [[0], [.42, 1.3, 0, 0], [.56, 0], [1]], goleR: [[0], [.42, 1.3, 0, 0], [.56, 0], [1]] }),
  czar: kl(.85, .45, { root: [[0], [.4, 0, 0, 0, 0, .1, 0], [.55, 0, 0, 0, 0, .02, .08], [1]], tulow: [[0], [.4, -.35, 0, 0], [.55, .25, 0, 0], [1]], glowa: [[0], [.4, -.3, 0, 0], [.55, .1, 0, 0], [1]], ramieL: [[0], [.4, -2.7, 0, .7], [.55, -1.5, 0, .1], [.75, -1.4, 0, .1], [1]], ramieR: [[0], [.4, -2.7, 0, -.7], [.55, -1.5, 0, -.1], [.75, -1.4, 0, -.1], [1]], przedL: [[0], [.4, -.3, 0, 0], [.55, .3, 0, 0], [1]], przedR: [[0], [.4, -.3, 0, 0], [.55, .3, 0, 0], [1]] }),
  traf: kl(.42, 0, { root: [[0], [.22, -.28, 0, .06, 0, .02, -.2, 1.12, .88, 1.05], [.55, .06, 0, 0, 0, 0, 0, .97, 1.04, .97], [1]], tulow: [[0], [.22, -.35, .2, 0], [1]], glowa: [[0], [.22, -.4, -.2, .15], [1]], ramieL: [[0], [.22, -.8, 0, .8], [1]], ramieR: [[0], [.22, -.8, 0, -.8], [1]] }),
  smierc: kl(.7, .4, { root: [[0], [.2, -.25, 0, 0, 0, .12, -.1], [.6, -1.35, 0, .12, 0, .16, -.35], [.72, -1.25, 0, .1, 0, .2, -.35], [1, -1.4, 0, .1, 0, .14, -.35]], ramieL: [[0], [.4, -2.4, 0, .8], [1, -2.8, 0, 1]], ramieR: [[0], [.4, -2.4, 0, -.8], [1, -2.8, 0, -1]], udoL: [[0], [.4, -.7, 0, 0], [1, -.2, 0, .1]], udoR: [[0], [.4, -.4, 0, 0], [1, 0, 0, -.1]], glowa: [[0], [.4, .3, 0, 0], [1, -.2, .4, 0]] }),
  radosc: kl(1, .3, { root: [[0], [.15, 0, 0, 0, 0, -.03, 0, 1.1, .85, 1.1], [.32, 0, 0, 0, 0, .35, 0, .95, 1.08, .95], [.5, 0, 0, 0, 0, 0, 0, 1.12, .86, 1.12], [.68, 0, 0, 0, 0, .25, 0], [.85, 0, 0, 0, 0, 0, 0, 1.06, .92, 1.06], [1]], ramieL: [[0], [.3, -2.9, 0, .4], [.7, -2.7, 0, .6], [1]], ramieR: [[0], [.3, -2.9, 0, -.4], [.7, -2.7, 0, -.6], [1]], glowa: [[0], [.3, -.3, .2, 0], [.7, -.3, -.2, 0], [1]] }),
  wejscie: kl(.6, .3, { root: [[0, 0, 0, 0, 0, 2.6, 0, .85, 1.25, .85], [.45, 0, 0, 0, 0, 0, 0, .92, 1.12, .92], [.55, 0, 0, 0, 0, 0, 0, 1.28, .7, 1.28], [.75, 0, 0, 0, 0, .05, 0, .95, 1.08, .95], [1]], ramieL: [[0, -2.6, 0, .6], [.5, -1.6, 0, .9], [1]], ramieR: [[0, -2.6, 0, -.6], [.5, -1.6, 0, -.9], [1]] })
};

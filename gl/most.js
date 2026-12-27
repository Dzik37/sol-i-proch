/* Most między starą grą (zwykłe skrypty) a sceną 3D (moduły). Jedno płótno WebGL wędruje między ekranami.
   GL3.pokaz(el, scena) wkłada płótno na początek el i rysuje scenę co klatkę. Scena: { S: THREE.Scene, C: kamera, krok(dt), rozmiar(w, h), pokaz?(), ukryj?(), tlo?: '#rrggbb' } */
import * as THREE from 'three';
import { R3, start3D, cienie } from './swiat.js';
const c = document.createElement('canvas'); c.className = 'gl3'; c.setAttribute('aria-hidden', 'true');
let akt = null, el = null, W = 0, Hh = 0, rO = null, blad = null;
try { start3D(c); } catch (e) { blad = e; console.warn('3D niedostępne', e); }
const mierz = () => { if (!el) return; const w = el.clientWidth, h = el.clientHeight; if (!w || !h || w === W && h === Hh) return; W = w; Hh = h; R3.w = w; R3.h = h; R3.R.setSize(w, h, false); akt?.rozmiar?.(w, h); };
export const GL3 = {
  THREE, c, R3, get ok() { return !blad; }, get scena() { return akt; }, sceny: {},
  pokaz(gdzie, sc) { if (blad) return false; if (c.parentNode !== gdzie) gdzie.prepend(c); el = gdzie; if (akt !== sc) { akt?.ukryj?.(); akt = sc; R3.scena = sc; sc.pokaz?.(); } W = Hh = 0; rO ||= new ResizeObserver(mierz); rO.disconnect(); rO.observe(gdzie); mierz(); cienie(); return true; },
  schowaj(sc) { if (sc && sc !== akt) return; akt?.ukryj?.(); akt = null; R3.scena = null; c.remove(); el = null; rO?.disconnect(); },
  cienie
};
window.GL3 = GL3;

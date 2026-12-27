/* Wczytuje całą część 3D. Gra (chmura.js → ui.js) czeka na obietnicę window.GL_GOTOWE; bez 3D rusza na obrazkach.
   Słaby internet: każdy plik próbujemy wczytać do 4 razy. */
let zal = 0; const spij = ms => new Promise(r => setTimeout(r, ms)), POST = () => window.LAD?.(.4 + ++zal / 16);
const wez = async n => { for (let i = 0; ; i++) try { const m = await import(`./${n}.js`); POST(); return m; } catch (e) { if (i > 2 || !(e instanceof TypeError)) throw e; await spij(400 * 2 ** i); } };
/* przeglądarka potrafi zapamiętać nieudany moduł do końca życia strony, więc na koniec pomaga tylko odświeżenie (najwyżej 2 razy) */
const odswiez = () => { try { const n = +sessionStorage.getItem('gl_od') || 0; if (n > 1 || navigator.onLine === false) return; sessionStorage.setItem('gl_od', n + 1); location.reload(); return new Promise(() => { }); } catch (e) { } };
window.GL_GOTOWE = (async () => {
  try { await wez('most'); for (const n of ['potwory', 'budynki2', 'jednostki']) await wez(n); } catch (e) { console.error('3D', e); await odswiez(); window.GL3 = undefined; return; }
  await Promise.all(['walka3d', 'wyspa3d', 'napad3d', 'mapy3d', 'kapitan3d', 'skrzynia3d'].map(n => wez(n).catch(async e => { console.error(n, e); if (e instanceof TypeError && /fetch|import|load/i.test(e.message)) await odswiez(); })));
  try { sessionStorage.removeItem('gl_od'); } catch (e) { }
})();

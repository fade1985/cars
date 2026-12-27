// Teclado, mando y pantalla táctil en una sola lectura.
// El volante lo lleva el piloto: solo hay gas y freno.
const TECLAS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freno', KeyS: 'freno', Space: 'freno' };
export function crearControles(accion) {
  const p = {}, antes = {};
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('button, summary') && ['Space', 'Enter'].includes(e.code)) return;
    if (TECLAS[e.code]) { if (accion('jugando')) e.preventDefault(); p[TECLAS[e.code]] = 1; }
    else if (!e.repeat) ({ KeyR: () => accion('volver'), KeyC: () => accion('camara'), KeyM: () => accion('sonido'), Escape: () => accion('pausa'), KeyP: () => accion('pausa') })[e.code]?.();
  });
  addEventListener('keyup', (e) => { if (TECLAS[e.code]) p[TECLAS[e.code]] = 0; });
  addEventListener('blur', () => { for (const k in p) p[k] = 0; });
  const tactil = matchMedia('(pointer: coarse)').matches, caja = document.getElementById('tactil');
  if (tactil) document.documentElement.classList.add('tactil');
  for (const b of caja.querySelectorAll('button')) {
    const pon = (v) => (e) => { e.preventDefault(); p[b.dataset.t] = v; b.classList.toggle('on', !!v); if (v) try { b.setPointerCapture(e.pointerId); } catch {} };
    b.addEventListener('pointerdown', pon(1)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, pon(0));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  return { tactil, leer() {
    const o = { gas: p.gas || 0, freno: p.freno || 0 };
    let g; try { g = [...navigator.getGamepads()].find(Boolean); } catch {}
    if (g) {
      const v = (i) => g.buttons[i]?.value || 0;
      o.gas = Math.max(o.gas, v(7)); o.freno = Math.max(o.freno, v(6));
      for (const [i, a] of [[3, 'camara'], [1, 'volver'], [9, 'pausa']]) { const on = v(i) > .5; if (on && !antes[i]) accion(a); antes[i] = on; }
    }
    return o;
  } };
}

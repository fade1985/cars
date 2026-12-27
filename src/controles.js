// Teclado, mando y pantalla táctil en una sola lectura.
// Con el piloto al volante, main.js solo hace caso al gas y al freno.
const TECLAS = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freno', KeyS: 'freno', Space: 'mano' };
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
    const o = { giro: (p.izq || 0) - (p.der || 0), gas: p.gas || 0, freno: p.freno || 0, mano: !!p.mano, fino: false };
    let g; try { g = [...navigator.getGamepads()].find(Boolean); } catch {}
    if (g) {
      const x = g.axes[0] || 0, v = (i) => g.buttons[i]?.value || 0;
      if (Math.abs(x) > .1) { o.giro = -Math.sign(x) * ((Math.abs(x) - .1) / .9) ** 1.4; o.fino = true; }
      o.gas = Math.max(o.gas, v(7)); o.freno = Math.max(o.freno, v(6)); o.mano ||= v(0) > .5;
      for (const [i, a] of [[3, 'camara'], [1, 'volver'], [9, 'pausa']]) { const on = v(i) > .5; if (on && !antes[i]) accion(a); antes[i] = on; }
    }
    return o;
  } };
}

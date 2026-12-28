// Mandos en pantalla: una banda para girar con el pulgar izquierdo y los pedales para el derecho.
// El dedo puede deslizarse sin levantarse: de lado a lado en la banda y de un pedal a otro.
const MUERTA = .08; // parte central de la banda que no gira

// Giro de -1 (derecha) a 1 (izquierda) según dónde esté el dedo. En los extremos ya es todo el volante
export function giroDe(x, izq, ancho) {
  const d = (x - izq - ancho / 2) / (ancho * .4), a = Math.min(1, Math.abs(d));
  return a <= MUERTA ? 0 : -Math.sign(d) * ((a - MUERTA) / (1 - MUERTA)) ** 1.25;
}

export function crearTactil(caja) {
  const banda = caja.querySelector('#giro'), pedales = [...caja.querySelectorAll('[data-t]')], dedos = new Map(), o = { giro: 0, gas: 0, freno: 0, mano: 0 };
  const cercano = (x, y) => { let m = null, dm = 1e9; for (const b of pedales) { const r = b.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) - r.width / 2; if (d < dm) { dm = d; m = b; } } return m; };
  function leerDedos() {
    o.giro = o.gas = o.freno = o.mano = 0; const pisados = new Set();
    for (const d of dedos.values()) if (d.gira) { const r = banda.getBoundingClientRect(); o.giro = giroDe(d.x, r.left, r.width); } else { const b = cercano(d.x, d.y); if (b) { pisados.add(b); o[b.dataset.t] = 1; } }
    for (const b of pedales) b.classList.toggle('on', pisados.has(b));
    banda.classList.toggle('on', [...dedos.values()].some(d => d.gira)); banda.style.setProperty('--giro', -o.giro);
  }
  const soltar = () => { dedos.clear(); leerDedos(); };
  caja.addEventListener('pointerdown', (e) => { e.preventDefault(); dedos.set(e.pointerId, { gira: banda.contains(e.target), x: e.clientX, y: e.clientY }); try { caja.setPointerCapture(e.pointerId); } catch {} leerDedos(); });
  caja.addEventListener('pointermove', (e) => { const d = dedos.get(e.pointerId); if (!d) return; d.x = e.clientX; d.y = e.clientY; leerDedos(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) caja.addEventListener(t, (e) => { if (dedos.delete(e.pointerId)) leerDedos(); });
  caja.addEventListener('contextmenu', (e) => e.preventDefault());
  caja.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // sin lupa, sin zoom y sin «atrás» al deslizar desde el borde en iOS
  return { o, soltar, get gira() { return banda.classList.contains('on'); } };
}

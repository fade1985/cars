// Seguir la carretera: la próxima curva que obliga a frenar, para la señal, y el giro que lleva el coche por su carril al pararse solo.
export const LATERAL = 5.6;  // m/s² que el coche aguanta con holgura; a partir de 7 se sale
const CARRIL = .47; // centro del carril derecho, en partes de la media calzada
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Por dónde va el coche: el metro de la ruta, el atajo si va por uno y si se ha salido. En un atajo la ruta avanza en proporción, hasta donde se retoma la carretera
export function situar(mundo, via, s, x, z) {
  let p = null; for (const c of mundo.cerca(x, z)) if (c.v === via && Math.abs(c.s - s) < 45 && (!p || c.d < p.d)) p = c;
  const q = mundo.enAtajo(x, z, 3), vale = q && q.v.madre === via && s > q.v.de - 45 && s < q.v.a + 45, por = vale && !(p && p.d < p.m + 1) ? { v: q.v, s: q.s } : null;
  return { s: Math.max(s, por ? q.v.de + (q.v.a - q.v.de) * q.s / q.v.largo : p ? p.s : s), por, fuera: !por && (!p || p.d > 13) };
}

export function guiar(fisica, mundo, via, s) {
  const d = s + 4 + Math.max(0, fisica.velocidad) * .42, p = mundo.punto(via, d, via.madre ? 0 : CARRIL * mundo.semi(via, d)); // por un atajo no hay carriles
  return Math.max(-1, Math.min(1, ang(Math.atan2(-(p.x - fisica.x), -(p.z - fisica.z)) - fisica.rumbo) * 2.6));
}
const curva = (mundo, via, s) => { let k = 0; for (let d = -6; d <= 6; d += 3) k += mundo.punto(via, s + d).curva; return k / 5; };

// La curva que más frenada exige desde aquí: velocidad de paso (m/s), distancia, deceleración necesaria y sentido
export function proximaFrenada(mundo, via, s, v, alcance = 240) {
  let peor = { exige: 0, paso: 99, dist: 0, lado: 0 };
  for (let d = 0; d < alcance; d += 4) {
    const k = curva(mundo, via, s + d), paso = Math.sqrt(LATERAL / Math.max(Math.abs(k), 1e-4)); if (paso >= v) continue;
    const exige = (v * v - paso * paso) / (2 * Math.max(3, d - 5));
    if (exige > peor.exige) peor = { exige, paso, dist: d, lado: Math.sign(k) };
  }
  return peor;
}

// Conduce entero: solo para las pruebas
export function pilotar(fisica, mundo, via, s, tope = 60) {
  const v = Math.max(0, fisica.velocidad), f = proximaFrenada(mundo, via, s, v), frena = f.exige > 5 || v > tope;
  return { giro: guiar(fisica, mundo, via, s), gas: !frena && f.exige < 3.5 ? 1 : 0, freno: frena ? Math.min(1, f.exige / 8) : 0, mano: false, fino: true };
}

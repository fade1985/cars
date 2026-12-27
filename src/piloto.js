// Piloto automático sencillo: sigue el eje de la vía. Se usa en las pruebas y para afinar la física.
export function pilotar(fisica, mundo, via, s, tope = 38) {
  const v = Math.max(0, fisica.velocidad), p = mundo.punto(via, s + 5 + v * .5, 1.5);
  const dx = p.x - fisica.x, dz = p.z - fisica.z;
  let e = Math.atan2(-dx, -dz) - fisica.rumbo; e = Math.atan2(Math.sin(e), Math.cos(e));
  let meta = tope;
  for (let d = 0; d < 110; d += 6) {
    const k = Math.abs(mundo.punto(via, s + d).curva);
    meta = Math.min(meta, Math.sqrt((6 / Math.max(k, .002)) + 2 * 5 * Math.max(0, d - 6)));
  }
  const dif = meta - v;
  return { giro: Math.max(-1, Math.min(1, e * 2.6)), gas: dif > 0 ? Math.min(1, dif * .5) : 0, freno: dif < -1 ? Math.min(1, -dif * .25) : 0, mano: false, fino: true };
}

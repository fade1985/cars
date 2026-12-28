// Sombreado del relieve para el mapa del menú: luz del noroeste, tintes por altitud y bordes que se funden con el fondo.
const LUZ = [-.55, .62, -.56], CLARO = [214, 205, 142], SOMBRA = [6, 26, 33], BAJO = [38, 88, 67], ALTO = [96, 116, 88], FONDO = [15, 47, 36];
const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Devuelve la dirección de una imagen que cubre el cuadrado de la zona
export async function sombrear({ dir, mundo: { n, paso, escala } }) {
  const r = await fetch('./datos/' + dir + 'relieve.bin'); if (!r.ok) throw new Error(`Relieve del mapa: ${r.status}`);
  const h = new Uint16Array(await r.arrayBuffer()), c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data, l = Math.hypot(...LUZ), llano = LUZ[1] / l, borde = n * .09;
  let mi = 65535, ma = 0; for (const v of h) { if (v < mi) mi = v; if (v > ma) ma = v; }
  for (let z = 0, k = 0; z < n; z++) for (let x = 0; x < n; x++, k++) {
    // pendiente a 20 y a 60 m: la primera da el detalle y la segunda, la forma de la sierra
    const p = (e) => { const x0 = Math.max(0, x - e), x1 = Math.min(n - 1, x + e), z0 = Math.max(0, z - e), z1 = Math.min(n - 1, z + e), f = escala / paso; return [(h[z * n + x1] - h[z * n + x0]) * f / (x1 - x0), (h[z1 * n + x] - h[z0 * n + x]) * f / (z1 - z0)]; };
    const a = p(1), b = p(3), px = (a[0] * .4 + b[0] * .6) * 1.7, pz = (a[1] * .4 + b[1] * .6) * 1.7;
    const s = (-px * LUZ[0] + LUZ[1] - pz * LUZ[2]) / (Math.hypot(px, 1, pz) * l) - llano;
    let o = mezcla(BAJO, ALTO, suave(0, 1, (h[k] - mi) / (ma - mi))); o = s > 0 ? mezcla(o, CLARO, Math.min(.62, s * 1.9)) : mezcla(o, SOMBRA, Math.min(.86, -s * 1.5));
    o = mezcla(FONDO, o, suave(0, borde, Math.min(x, z, n - 1 - x, n - 1 - z)));
    d[k * 4] = o[0]; d[k * 4 + 1] = o[1]; d[k * 4 + 2] = o[2]; d[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); return URL.createObjectURL(await new Promise(v => c.toBlob(v, 'image/webp', .9)));
}

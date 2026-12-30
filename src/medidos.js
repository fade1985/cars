// Árboles medidos: donde el IGN ha medido la altura de la vegetación (tools/arboles.py), cada árbol va en su sitio y con su altura. Sin dependencia de Three.js.
import { azar } from './mundo.js';
import { enCalle } from './asentar.js';

const LADO = 200, ALTO = 8.3, MATA = .85; // tesela, y altura de los modelos a tamaño 1
const clave = (i, j) => (i + 100) * 1000 + j + 100;

// `d`: el contenido de arboles.bin, enteros de 16 bits (formato en tools/arboles.py)
export function leerMedidos(d) {
  const n = d[0], r = new Map(); let k = 1 + n * 4;
  for (let t = 0; t < n; t++) { const [i, j, a, b] = d.subarray(1 + t * 4, 5 + t * 4); r.set(clave(i - 100, j - 100), { arb: d.subarray(k, k += a * 3), mat: d.subarray(k, k += b * 3) }); }
  return r;
}
const dentro = (e, x, z, aire) => { const c = Math.cos(e.ang), s = Math.sin(e.ang), dx = x - e.x, dz = z - e.z; return Math.abs(dx * c + dz * s) < e.a / 2 + aire && Math.abs(dz * c - dx * s) < e.b / 2 + aire; };

// Árboles y matas de la tesela (i, j) como los guarda vegetacion.js: x, y, z, tamaño, giro, matiz. Nulo si no está medida.
export function medidosEn(m, i, j) {
  const t = m.medidos?.get(clave(i, j)); if (!t) return null;
  const r = azar(i * 7919 + j * 104729 + 1), x0 = i * LADO, z0 = j * LADO, q = {}, plantados = m.calles.flatMap(c => c.arboles).filter(a => a.x > x0 - 5 && a.x < x0 + LADO + 5 && a.z > z0 - 5 && a.z < z0 + LADO + 5);
  const lista = (l, via, casa, aparte, tam) => {
    const o = [];
    for (let k = 0; k < l.length; k += 3) {
      let x = x0 + l[k] / 10, z = z0 + l[k + 1] / 10; const h = l[k + 2] / 10, giro = r() * 6.283; let matiz = r(); if (h < 2.5 && (matiz * 7.1) % 1 < .42) matiz = (matiz + .07) % 1; // mata alta, no helecho (ver #cerca en vegetacion.js)
      const p = m.cerca(x, z, 12).sort((a, b) => a.d - b.d)[0]; if (p && p.d < p.m + via) { if (p.d < 2) continue; m.punto(p.v, p.s, Math.sign(p.lat) * (p.m + via + .1), q); ({ x, z } = q); } // la copa asoma sobre la calzada: el pie, en la cuneta
      if (m.cerca(x, z, 12).some(p => p.d < p.m + via) || enCalle(m, x, z) === 2 || m.casasCerca(x, z).some(e => dentro(e, x, z, e.objeto ? .5 : casa)) || plantados.some(a => Math.hypot(a.x - x, a.z - z) < aparte)) continue;
      const y = m.altura(x, z); if (y > m.nivelEn(x, z) + .3) o.push(x, y, z, tam(h), giro, matiz);
    }
    return o;
  };
  return { arb: lista(t.arb, 2.2, 1.2, 3.4, h => Math.min(2.1, Math.max(.36, h / ALTO))), mat: lista(t.mat, 2, .8, 1.6, h => Math.min(2.1, h / MATA)) };
}

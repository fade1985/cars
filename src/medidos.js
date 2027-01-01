// Árboles medidos: donde el IGN ha medido la altura de la vegetación (tools/arboles.py), cada árbol va en su sitio y con su altura. Sin dependencia de Three.js.
import { azar } from './mundo.js';
import { enCalle, enClaro } from './asentar.js';
import { margenEn } from './margenes.js';

const LADO = 200, ALTO = 8.3, MATA = .85; // tesela, y altura de los modelos a tamaño 1
const clave = (i, j) => (i + 100) * 1000 + j + 100;

// `d`: el contenido de arboles.bin, enteros de 16 bits (formato en tools/arboles.py)
// `g`: el de margen.bin (tools/medir/medir.py): cuántos árboles, cuántas matas y luego x, z y altura de cada uno, en decímetros
export function leerMedidos(d, g) {
  const n = d[0], r = new Map(); let k = 1 + n * 4;
  for (let t = 0; t < n; t++) { const [i, j, a, b] = d.subarray(1 + t * 4, 5 + t * 4); r.set(clave(i - 100, j - 100), { arb: d.subarray(k, k += a * 3), mat: d.subarray(k, k += b * 3) }); }
  for (let k = 0; g && k < g[0] + g[1]; k++) { const [x, z, h] = Array.from(g.subarray(2 + k * 3, 5 + k * 3), e => e / 10), t = r.get(clave(Math.floor(x / LADO), Math.floor(z / LADO))); if (t) (t.borde ||= [[], []])[k < g[0] ? 0 : 1].push(x, z, h); }
  return r;
}
const dentro = (e, x, z, aire) => { const c = Math.cos(e.ang), s = Math.sin(e.ang), dx = x - e.x, dz = z - e.z; return Math.abs(dx * c + dz * s) < e.a / 2 + aire && Math.abs(dz * c - dx * s) < e.b / 2 + aire; };

// Árboles y matas de la tesela (i, j) como los guarda vegetacion.js: x, y, z, tamaño, giro, matiz. Nulo si no está medida.
export function medidosEn(m, i, j) { const g = medir(m, i, j); for (;;) { const { done, value } = g.next(); if (done) return value; } }
// Lo mismo a ratos: cede el paso cada pocas plantas, para repartirlo entre fotogramas
export function* medir(m, i, j) {
  const t = m.medidos?.get(clave(i, j)); if (!t) return null;
  const r = azar(i * 7919 + j * 104729 + 1), x0 = i * LADO, z0 = j * LADO, q = {}, plantados = m.calles.flatMap(c => c.arboles).filter(a => a.x > x0 - 5 && a.x < x0 + LADO + 5 && a.z > z0 - 5 && a.z < z0 + LADO + 5);
  const lista = function* (l, via, casa, aparte, tam) {
    const o = [];
    for (let k = 0; k < l.length; k += 3) {
      if (k % 24 === 21) yield;
      let x = x0 + l[k] / 10, z = z0 + l[k + 1] / 10; const h = l[k + 2] / 10, giro = r() * 6.283; let matiz = r(); if (h < 2.5 && (matiz * 7.1) % 1 < .42) matiz = (matiz + .07) % 1; // mata alta, no helecho (ver #cerca en vegetacion.js)
      const p = m.cerca(x, z, 20).sort((a, b) => a.d - b.d)[0]; if (p && p.d < p.m + 13.5 && margenEn(m, p.v, p.s, p.lat)) continue; // eso está en margen.bin
      if (p && p.d < p.m + via) { if (p.d < 2) continue; m.punto(p.v, p.s, Math.sign(p.lat) * (p.m + via + .1), q); ({ x, z } = q); } // la copa asoma sobre la calzada: el pie, en la cuneta
      if (m.cerca(x, z, 12).some(p => p.d < p.m + via) || enCalle(m, x, z) === 2 || enClaro(m, x, z) || m.casasCerca(x, z).some(e => dentro(e, x, z, e.objeto ? .5 : casa)) || plantados.some(a => Math.hypot(a.x - x, a.z - z) < aparte)) continue;
      const y = m.altura(x, z); if (y > m.nivelEn(x, z) + .3) o.push(x, y, z, tam(h), giro, matiz);
    }
    return o;
  };
  const o = { arb: yield* lista(t.arb, 2.2, 1.2, 3.4, h => Math.min(2.1, Math.max(.36, h / ALTO))), mat: yield* lista(t.mat, 2, .8, 1.6, h => Math.min(2.1, h / MATA)) };
  return m.margen && t.borde ? yield* orilla(m, t.borde, o, r, plantados) : o;
}
// Lo que hay a menos de 14 m del asfalto: cada planta donde la midió el láser, de la clase que se ve en Street View (margenes.js). Añade los árboles a `o.arb`, con su especie en `o.esp`, y las matas en una lista por clase
export const CLASES = ['escoba', 'zarza', 'brote', 'helecho'];
function* orilla(m, [arb, mat], o, r, plantados) {
  const q = {}, orl = CLASES.map(() => []), esp = [];
  const planta = (x, z, aire, casa, aparte) => { // dónde cabe: fuera del asfalto, de lo pavimentado, de casas y tapias y de lo ya plantado a mano
    const p = m.cerca(x, z, 20).sort((a, b) => a.d - b.d)[0], t = p && margenEn(m, p.v, p.s, p.lat); if (!t) return null;
    if (p.d < p.m + aire) { m.punto(p.v, p.s, Math.sign(p.lat) * (p.m + aire), q); ({ x, z } = q); } if (m.cerca(x, z, 12).some(p => p.d < p.m + aire - .05) || enCalle(m, x, z) === 2 || enClaro(m, x, z)) return null;
    if (m.casasCerca(x, z).some(e => dentro(e, x, z, e.objeto ? .3 : casa)) || plantados.some(a => Math.hypot(a.x - x, a.z - z) < aparte)) return null;
    const y = m.altura(x, z); return y > m.nivelEn(x, z) + .3 ? { x, y, z, t } : null;
  };
  for (let k = 0; k < arb.length; k += 3) { if (k % 24 === 21) yield; const h = arb[k + 2], giro = r() * 6.283, matiz = r(), e = r(), p = planta(arb[k], arb[k + 1], 1.3 + e * .5 + (h < 5 ? .5 : 0), 1.2, 3.2); if (p) { esp[o.arb.length / 6] = p.t.pinos ? 2 : e < .5 ? 0 : 1; o.arb.push(p.x, p.y, p.z, Math.min(2.1, Math.max(.32, h / ALTO)), giro, matiz); } }
  for (let k = 0; k < mat.length; k += 3) {
    if (k % 24 === 21) yield;
    const h = mat[k + 2], giro = r() * 6.283, matiz = r(), e = r(), p = planta(mat[k], mat[k + 1], .35 + h * .4, .6, 1.5); if (!p) continue;
    let c = 0, a = p.t.plantas[0]; while (e > a && c < 3) a += p.t.plantas[++c]; if (c === 3 && h > 1.3) c = 2; orl[c].push(p.x, p.y, p.z, h, giro, matiz); // los helechos no levantan tanto
  }
  return { ...o, esp, orl };
}

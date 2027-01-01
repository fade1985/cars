// El mundo de una zona con sus calles puestas, tal como lo ve el juego. Lo usan los demás comandos de esta carpeta.
// A solas escribe en JSON lo que necesita laser.py: node tools/medir/mundo.mjs lomba 360 660
//   eje: cada metro, [s, x, z, tx, tz, altitud, media calzada, [metros de verdad a la derecha del eje de cada lat anotado]]; lats: esos lat anotados; casas: la planta de cada casa puesta en el juego
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Mundo } from '../../src/mundo.js';
import { ZONAS } from '../../src/zonas.js';
import { asentar } from '../../src/asentar.js';
import { medida } from '../../src/casa.js';

export function cargar(zona) {
  const Z = ZONAS.find(z => z.dir === `${zona}/`); if (!Z) { console.error(`No hay ninguna zona «${zona}». Están: ${ZONAS.map(z => z.dir.slice(0, -1)).filter(Boolean).join(', ')}`); process.exit(1); }
  const lee = (f, T) => { const b = readFileSync(new URL(`../../public/datos/${Z.dir}${f}`, import.meta.url)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const m = new Mundo(JSON.parse(Buffer.from(lee('mundo.json', Uint8Array))), lee('relieve.bin', Uint16Array), lee('mascaras.bin', Uint8Array), Z.medidos && lee('franja.bin', Int16Array), Z.medidos && lee('cuneta.bin', Int16Array));
  for (const d of Z.detalle || []) asentar(m, d);
  return { m, ruta: m.rutas[0], v: m.rutas[0].via };
}
// Las cuatro esquinas de una caja de choque
export const esquinas = (e) => { const c = Math.cos(e.ang), n = Math.sin(e.ang); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e.x + (i * e.a * c - j * e.b * n) / 2, e.z + (i * e.a * n + j * e.b * c) / 2]); };
// Las casas de las calles que tocan el tramo, con la planta de sus paredes y el nombre con el que se buscan en el código
export function casasDe(m, v, s0, s1) {
  return m.calles.filter(c => c.v === v && c.D.tramo[1] > s0 && c.D.tramo[0] < s1).flatMap(c => c.casas.map((caja, i) => {
    const e = c.D.edificios[i], lazo = e.techo || e.borde, donde = e.techo || e.borde?.[0] || e.en || e.huella || [e.s, e.lat];
    return { calle: c.D.nombre, i, e, caja, medida: !!lazo, pies: lazo ? medida(e).pies : esquinas({ ...caja, a: caja.ancho, b: caja.fondo, ang: -caja.fi }), id: `${c.D.nombre} ${i} [${donde.slice(0, 2).join(', ')}]` };
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [zona, s0, s1] = [process.argv[2], ...process.argv.slice(3).map(Number)], { m, v } = cargar(zona), r = (n, d = 3) => +n.toFixed(d), lats = Array.from({ length: 161 }, (_, i) => r(i * .25 - 20, 2)), eje = [];
  for (let s = Math.max(0, Math.floor(s0)); s <= Math.min(v.largo, s1); s++) { const p = m.punto(v, s); eje.push([s, r(p.x), r(p.z), r(p.tx, 5), r(p.tz, 5), r(p.y), r(m.semi(v, s)), lats.map(l => r(m.lateral(v, s, l)))]); }
  console.log(JSON.stringify({ eje, lats, casas: casasDe(m, v, s0, s1).map(c => ({ id: c.id, medida: c.medida, pies: c.pies.map(p => p.map(n => r(n))) })) }));
}

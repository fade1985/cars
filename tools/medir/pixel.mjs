// De un píxel de Street View al terreno: en qué metro de la ruta, a qué distancia del eje y en qué coordenadas pisa lo que se ve ahí.
// Uso, desde la raíz: node tools/medir/pixel.mjs lomba "<dirección de Street View>" 628,530 885,478 …
// La dirección es la que queda en el navegador (…/@lat,lon,…80y,90h,84t/…). Los píxeles, los de una captura a 1200 × 700 (otro tamaño: --vista=ancho,alto), y siempre el pie del objeto.
import { readFileSync } from 'node:fs';
import { Mundo } from '../../src/mundo.js';
import { ZONAS } from '../../src/zonas.js';
import { asentar } from '../../src/asentar.js';

const args = process.argv.slice(2), vista = args.find(a => a.startsWith('--vista=')), [ancho, alto] = vista ? vista.slice(8).split(',').map(Number) : [1200, 700];
const [zona, url, ...puntos] = args.filter(a => !a.startsWith('--')), toma = /@(-?[\d.]+),(-?[\d.]+),.*?([\d.]+)y(?:,([\d.]+)h)?(?:,([\d.]+)t)?/.exec(url ?? '');
if (!toma || !puntos.length) { console.error('node tools/medir/pixel.mjs lomba "https://www.google.com/maps/@42.08,-6.64,…80y,90h,84t/…" 628,530 …'); process.exit(1); }
const [lat, lon, fov, rumbo = 0, mira = 90] = toma.slice(1).map(e => e === undefined ? undefined : +e), OJO = 2.5; // altura de la cámara del coche de Google

const dir = `${zona}/`, { detalle, medidos } = ZONAS.find(z => z.dir === dir), lee = (f, T) => { const b = readFileSync(new URL(`../../public/datos/${dir}${f}`, import.meta.url)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const m = new Mundo(JSON.parse(Buffer.from(lee('mundo.json', Uint8Array))), lee('relieve.bin', Uint16Array), lee('mascaras.bin', Uint8Array), medidos && lee('franja.bin', Int16Array), medidos && lee('cuneta.bin', Int16Array));
for (const d of detalle) asentar(m, d);
const v = m.rutas[0].via;

function utm(la, lo) { // grados a UTM 29N, en las coordenadas del juego
  const a = 6378137, f = 1 / 298.257222101, k = .9996, R = Math.PI / 180, e2 = f * (2 - f), ep = e2 / (1 - e2), p = la * R, s = Math.sin(p), c = Math.cos(p), N = a / Math.sqrt(1 - e2 * s * s), T = Math.tan(p) ** 2, C = ep * c * c, A = (lo + 9) * R * c;
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p));
  return [500000 + k * N * (A + (1 - T + C) * A ** 3 / 6) - 693500, 4660500 - k * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24))];
}
function enRuta(x, z) { // el metro y el lado, como se anotan en las calles
  const c = m.cerca(x, z, 60).filter(p => p.v === v).sort((a, b) => a.d - b.d)[0]; if (!c) return ['—', '—']; let mejor = 1e9, r; const q = {};
  for (let s = c.s - 15; s < c.s + 15; s += .1) for (let l = c.lat - 3; l < c.lat + 3; l += .2) { m.anotado(v, s, l, q); const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < mejor) { mejor = d; r = [s, l]; } }
  return r.map(e => e.toFixed(1));
}
const [x, z] = utm(lat, lon), h = rumbo * Math.PI / 180, p = (mira - 90) * Math.PI / 180, f = alto / 2 / Math.tan(fov * Math.PI / 360), y = m.altura(x, z) + OJO;
console.log(`cámara: metro ${enRuta(x, z).join(', a ')} del eje; mundo ${x.toFixed(1)}, ${z.toFixed(1)}`);
for (const t of puntos) {
  const [px, py] = t.split(',').map(Number), u = (px - ancho / 2) / f, w = (alto / 2 - py) / f, fr = Math.cos(p) - w * Math.sin(p), sube = Math.sin(p) + w * Math.cos(p), dx = Math.sin(h) * fr + Math.cos(h) * u, dz = -Math.cos(h) * fr + Math.sin(h) * u;
  let d = 1; while (d < 80 && y + sube * d > m.altura(x + dx * d, z + dz * d)) d += .05; if (d >= 80) { console.log(`${t}: no toca el suelo antes de 80 m`); continue; }
  const X = x + dx * d, Z = z + dz * d; console.log(`${t}: metro ${enRuta(X, Z).join(', a ')} del eje; mundo ${X.toFixed(1)}, ${Z.toFixed(1)}; a ${Math.hypot(X - x, Z - z).toFixed(1)} m de la cámara`);
}

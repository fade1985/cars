// Ajusta la carretera de El Puente a San Miguel a la de verdad: eje, anchura, rayas y relieve pegado a la vía.
// `eje_lomba.json` son medidas sobre la ortofoto del PNOA desenrollada a lo largo de la vía, siguiendo la raya central; bajo los árboles, la plataforma que se ve en el LiDAR. Cada 5 m:
//   desvio  metros a la derecha entre el eje de OpenStreetMap y el real     medio  medio ancho del asfalto
//   rayas   0 sin raya, 1 discontinua, 2 continua: `eje` [s0, s1, raya], si no dice nada, 1; `borde` [s0, s1, lado (-1 izquierda, 1 derecha, 0 los dos), raya], si no, 2.
//           `claro`: donde el asfalto oscuro con arcén de hormigón pasa a claro con la raya más adentro
// Uso: node tools/calzada.mjs (después de preparar.py lomba). Escribe public/datos/lomba/mundo.json y franja.bin.
// franja.bin, enteros de 16 bits: nº de teselas y, por cada una, i, j y 33 x 33 diferencias en cm con el relieve de 10 m, cada 2 m.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Mundo } from '../src/mundo.js';

const aqui = (f) => new URL(f, import.meta.url), DATOS = '../public/datos/lomba/', CACHE = aqui('cache/lomba/mdt2/');
const T = JSON.parse(readFileSync(aqui('eje_lomba.json'))), json = JSON.parse(readFileSync(aqui(DATOS + 'mundo.json'))), via = json.carreteras[T.ref];
mkdirSync(CACHE, { recursive: true });
// el eje sin ajustar se guarda aparte para poder repetirlo
const fBase = aqui('cache/lomba/eje_base.json');
if (!via.desvio) writeFileSync(fBase, JSON.stringify(via)); else if (!existsSync(fBase)) throw new Error('El eje ya está ajustado y falta el original: ejecuta antes tools/preparar.py lomba');
const base = JSON.parse(readFileSync(fBase)); Object.assign(via, base); delete via.desvio; delete via.medio; delete via.rayas;
const bin = readFileSync(aqui(DATOS + 'relieve.bin')), m = new Mundo(structuredClone(json), new Uint16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)), new Uint8Array(readFileSync(aqui(DATOS + 'mascaras.bin'))));

// ---------- modelo del terreno de 2 m del IGN ----------
const OX = 693500, OY = 4660500, L = .004, teselas = new Map();
function geo(x, z) { // UTM 29N a grados, serie de Krüger
  const a = 6378137, f = 1 / 298.257222101, k0 = .9996, n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
  const xi = (OY - z) / (k0 * A), et = (x + OX - 500000) / (k0 * A); let u = xi, v = et;
  [n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96, n * n / 48 + n ** 3 / 15, 17 * n ** 3 / 480].forEach((c, j) => { const q = 2 * (j + 1); u -= c * Math.sin(q * xi) * Math.cosh(q * et); v -= c * Math.cos(q * xi) * Math.sinh(q * et); });
  const c = Math.asin(Math.sin(u) / Math.cosh(v)); let la = c; [2 * n - 2 * n * n / 3 - 2 * n ** 3, 7 * n * n / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15].forEach((d, j) => la += d * Math.sin(2 * (j + 1) * c));
  return [la * 180 / Math.PI, -9 + Math.atan2(Math.sinh(v), Math.cos(u)) * 180 / Math.PI];
}
async function bajar(i, j) {
  const f = new URL(`${i}_${j}.json`, CACHE); if (existsSync(f)) return JSON.parse(readFileSync(f));
  const r = await fetch(`https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageId=Elevacion4258_2&subset=Lat(${(i * L).toFixed(4)},${((i + 1) * L).toFixed(4)})&subset=Long(${(j * L).toFixed(4)},${((j + 1) * L).toFixed(4)})&format=application/asc`);
  if (!r.ok) throw new Error('MDT del IGN: ' + r.status); const t = await r.text(), l = t.slice(t.indexOf('ncols')).split('\n'), nc = +l[0].split(/\s+/)[1], nr = +l[1].split(/\s+/)[1];
  const g = l.map(v => v.trim().split(/\s+/)).filter(v => v.length > 9).slice(0, nr).map(v => v.map(Number)); if (g.length !== nr || g.some(v => v.length !== nc || v.some(h => !(h > 100)))) throw new Error(`Tesela ${i} ${j} incompleta`);
  const o = { nc, nr, g }; writeFileSync(f, JSON.stringify(o)); return o;
}
async function mdt(x, z) {
  const [la, lo] = geo(x, z), i = Math.floor(la / L), j = Math.floor(lo / L), k = i + '_' + j; if (!teselas.has(k)) teselas.set(k, bajar(i, j));
  const { nc, nr, g } = await teselas.get(k), r = Math.max(0, Math.min(nr - 1.001, (i + 1 - la / L) * nr - .5)), c = Math.max(0, Math.min(nc - 1.001, (lo / L - j) * nc - .5)), p = r | 0, q = c | 0, u = r - p, v = c - q;
  return (g[p][q] * (1 - v) + g[p][q + 1] * v) * (1 - u) + (g[p + 1][q] * (1 - v) + g[p + 1][q + 1] * v) * u;
}
const rampa = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const suavizar = (l, sigma) => { const R = Math.ceil(sigma * 3); return l.map((_, i) => { let a = 0, w = 0; for (let d = -R; d <= R; d++) { const g = Math.exp(-d * d / (2 * sigma * sigma)); a += g * l[Math.min(l.length - 1, Math.max(0, i + d))]; w += g; } return a / w; }); };

// ---------- eje, anchura y rasante ----------
const v = m.vias.find(v => v.ref === T.ref), N = v.n, tabla = (l, s) => { const f = Math.min(l.length - 1.001, s / T.paso), i = f | 0; return l[i] + (l[i + 1] - l[i]) * (f - i); };
const fin = (T.desvio.length - 1) * T.paso, S = Array.from({ length: N }, (_, i) => i * v.paso);
const mide = S.map(s => (s < fin ? tabla(T.desvio, s) : T.desvio.at(-1) * (1 - rampa(fin, fin + 60, s)))); // más allá de lo medido se vuelve poco a poco al eje de siempre
const X0 = Array.from(v.x), Z0 = Array.from(v.z), X = suavizar(X0.map((x, i) => x - v.tz[i] * mide[i]), 1), Z = suavizar(Z0.map((z, i) => z + v.tx[i] * mide[i]), 1);
X[0] = X0[0]; Z[0] = Z0[0];
const desvio = X.map((x, i) => (Z[i] - Z0[i]) * v.tx[i] - (x - X0[i]) * v.tz[i]), medio = S.map(s => tabla(T.medio, Math.min(s, fin)));
const tx = X.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), l = Math.hypot(X[b] - X[a], Z[b] - Z[a]); return [(X[b] - X[a]) / l, (Z[b] - Z[a]) / l]; });
let h = []; for (let i = 0; i < N; i++) { const l = await Promise.all([-1.6, -.8, 0, .8, 1.6].map(o => mdt(X[i] - tx[i][1] * o, Z[i] + tx[i][0] * o))); h.push(l.reduce((a, b) => a + b) / 5); }
for (const [a, b] of v.puentes) { const i = Math.ceil((a - 4) / v.paso) - 1, j = Math.floor((b + 4) / v.paso) + 1; for (let k = i + 1; k < j; k++) h[k] = h[i] + (h[j] - h[i]) * (k - i) / (j - i); } // el modelo no trae el tablero
h = suavizar(h, 1.75); // 7 m
const cruces = m.vias.filter(w => w !== v).flatMap(w => Array.from(w.x, (x, i) => [x, w.z[i]])), junto = X.map((x, i) => Math.min(...cruces.map(([a, b]) => Math.hypot(a - x, b - Z[i]))));
h = h.map((y, i) => { const k = rampa(8, 40, junto[i]); return v.y[i] * (1 - k) + y * k; }); // en los cruces se queda la altura con la que empalman las otras carreteras
const dos = (x) => Math.round(x * 100) / 100;
via.puntos = X.flatMap((x, i) => [dos(x), dos(h[i]), dos(Z[i])]); via.desvio = desvio.map(dos); via.medio = medio.map(dos); via.rayas = T.rayas;
for (const r of json.rutas) if (r.ref === T.ref) { let a = 0, b = 0; for (let i = Math.ceil(r.ini / v.paso); i < Math.floor(r.fin / v.paso); i++) { const d = h[i + 1] - h[i]; if (d > 0) a += d; else b -= d; } r.sube = Math.round(a); r.baja = Math.round(b); }
writeFileSync(aqui(DATOS + 'mundo.json'), JSON.stringify(json));

// ---------- relieve fino en una franja a cada lado ----------
const LADO = 64, PASO = 2, C = LADO / PASO + 1, CERCA = 34, LEJOS = 50, eje = X.map((x, i) => [x, Z[i]]), claves = new Set();
for (const [x, z] of eje) for (let a = -LEJOS; a <= LEJOS; a += 10) for (let b = -LEJOS; b <= LEJOS; b += 10) if (a * a + b * b <= LEJOS * LEJOS) claves.add(Math.floor((x + a) / LADO) + ',' + Math.floor((z + b) / LADO));
const agua = json.rios.flatMap(({ media, puntos: p }) => Array.from({ length: p.length / 3 }, (_, i) => [p[i * 3], p[i * 3 + 2], media])), sale = [], difs = [];
for (const k of claves) {
  const [i, j] = k.split(',').map(Number), x0 = i * LADO, z0 = j * LADO, ej = eje.filter(([x, z]) => Math.hypot(x - x0 - 32, z - z0 - 32) < LEJOS + 50), ag = agua.filter(([x, z]) => Math.hypot(x - x0 - 32, z - z0 - 32) < 140), t = [];
  for (let b = 0; b < C; b++) for (let a = 0; a < C; a++) {
    const x = x0 + a * PASO, z = z0 + b * PASO, d = Math.min(...ej.map(([p, q]) => Math.hypot(p - x, q - z))), r = Math.min(...ag.map(([p, q, w]) => Math.hypot(p - x, q - z) - w));
    const w = (1 - rampa(CERCA, LEJOS, d)) * rampa(6, 26, r); t.push(w < .004 ? 0 : Math.round(((await mdt(x, z)) - m.relieve(x, z)) * w * 100)); // junto al río manda el cauce ya tallado
  }
  if (t.some(Boolean)) { sale.push(i, j, ...t); difs.push(...t); }
}
const n = sale.length / (2 + C * C); writeFileSync(aqui(DATOS + 'franja.bin'), new Uint8Array(Int16Array.from([n, ...sale]).buffer));
const pc = (l, p) => { l = l.map(Math.abs).sort((a, b) => a - b); return l[Math.floor((l.length - 1) * p)].toFixed(2); }, largo = X.reduce((a, x, i) => i ? a + Math.hypot(x - X[i - 1], Z[i] - Z[i - 1]) : 0, 0);
console.log(`eje: movido ${pc(desvio, .5)} m de mediana, ${pc(desvio, .95)} m el 5 % que más, ${pc(desvio, 1)} m como mucho; largo ${largo.toFixed(0)} m (antes ${v.largo.toFixed(0)})`);
console.log(`rasante: cambia ${pc(h.map((y, i) => y - v.y[i]), .5)} m de mediana y ${pc(h.map((y, i) => y - v.y[i]), 1)} m como mucho; pendiente máxima ${(Math.max(...h.slice(1).map((y, i) => Math.abs(y - h[i]))) / v.paso * 100).toFixed(1)} %`);
console.log(`franja: ${n} teselas; cambia ${pc(difs.filter(Boolean).map(d => d / 100), .5)} m de mediana y ${pc(difs.map(d => d / 100), .99)} m el 1 % que más`);

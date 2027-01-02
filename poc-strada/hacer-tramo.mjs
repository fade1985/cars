// Saca de los datos medidos del juego el tramo de la PoC y lo escribe en datos/tramo.js, en el formato que espera cambios/route.js.
// Uso: node poc-strada/hacer-tramo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Mundo } from '../src/mundo.js';
import { leerMedidos, medidosEn } from '../src/medidos.js';
import { LOMBA } from '../src/margenes.js';
import { MONTE } from '../src/monte.js';
import { CORTES, MEDIA, PASO_D, desviar } from './cambios/perfil.js';

const S0 = 3700, LARGO = 600;            // de la salida de Riego a la entrada de San Miguel, en metros de la ruta
const ANTES = 520, DESPUES = 1000;       // lo que se ve por detrás de la salida y más allá del final
const DIR = new URL('../public/datos/lomba/', import.meta.url);
const bin = (f) => { const b = readFileSync(new URL(f, DIR)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const m = new Mundo(JSON.parse(readFileSync(new URL('mundo.json', DIR), 'utf8')));
m.poner(new Uint16Array(bin('relieve.bin')), new Uint8Array(bin('mascaras.bin')), new Int16Array(bin('franja.bin')), new Int16Array(bin('cuneta.bin')));
m.margen = LOMBA; m.medidos = leerMedidos(new Uint16Array(bin('arboles.bin')), new Int16Array(bin('margen.bin')));
const v = m.rutas[0].via;

const gauss = (l, s) => { // media ponderada, con los extremos prolongados en línea recta
  const r = Math.ceil(s * 3), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), t = w.reduce((a, b) => a + b), n = l.length;
  const en = (i) => i < 0 ? l[0] + (l[1] - l[0]) * i : i >= n ? l[n - 1] + (l[n - 1] - l[n - 2]) * (i - n + 1) : l[i];
  return l.map((_, i) => w.reduce((a, k, j) => a + k * en(i + j - r), 0) / t);
};

// El eje: cada metro, suavizado lo justo para que el coche no note los escalones del láser
const n = ANTES + LARGO + DESPUES + 1, eje = Array.from({ length: n }, (_, i) => m.punto(v, S0 - ANTES + i));
let X = gauss(eje.map(p => p.x), 3), Z = gauss(eje.map(p => p.z), 3), Y = gauss(eje.map(p => p.y), 4);
{ // de nuevo a metro exacto: al suavizar, las curvas se acortan
  const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1], Y[i] - Y[i - 1]));
  const k0 = s[ANTES], a = (A, q) => { let i = s.findIndex(k => k > q); i = i < 1 ? (i < 0 ? n - 1 : 1) : i; return A[i - 1] + (A[i] - A[i - 1]) * (q - s[i - 1]) / (s[i] - s[i - 1]); };
  [X, Y, Z] = [X, Y, Z].map(A => Array.from({ length: n }, (_, i) => a(A, k0 + i - ANTES)));
}
let H = X.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return Math.atan2(X[b] - X[a], -(Z[b] - Z[a])); });
for (let i = 1; i < n; i++) while (Math.abs(H[i] - H[i - 1]) > Math.PI) H[i] += H[i] < H[i - 1] ? 2 * Math.PI : -2 * Math.PI;
H = gauss(H, 2);
const caida = gauss(Array.from({ length: n }, (_, i) => { const k = Math.min(v.n - 1, Math.round((S0 - ANTES + i) / v.paso)); return Math.max(-.08, Math.min(.08, (v.caida[0][k] + v.caida[1][k]) / 2)); }), 5);

// Se gira el mundo para que la ruta vaya, de media, hacia -z: así el sol y el cielo de Strada, que son fijos, quedan delante del coche
const giro = H.slice(ANTES, ANTES + LARGO).reduce((a, b) => a + b) / LARGO, c = Math.cos(-giro), s = Math.sin(-giro), ox = X[ANTES], oz = Z[ANTES];
const aqui = (x, z) => [(x - ox) * c - (z - oz) * s, (x - ox) * s + (z - oz) * c], alla = (x, z) => [x * c + z * s + ox, -x * s + z * c + oz];
const LEJOS = { lado: 50, n: 161 }, medio = (LEJOS.n - 1) / 2 * LEJOS.lado, lejos = [];
for (let j = 0; j < LEJOS.n; j++) for (let i = 0; i < LEJOS.n; i++) { const [x, z] = alla(i * LEJOS.lado - medio, j * LEJOS.lado - medio), q = Math.min(1, 3900 / Math.max(Math.abs(x), Math.abs(z))); lejos.push(m.relieve(x * q, z * q)); }
const suelo = Math.min(...lejos) - 12; // el cero de Strada es el agua del lago: aquí queda por debajo de todo

const E = X.map((x, i) => aqui(x, Z[i])), A = H.map(h => h - giro), A2 = gauss(A, 110), YL = Y.map(y => y - suelo);
const K = gauss(A.map((_, i) => (A[Math.min(n - 1, i + 1)] - A[Math.max(0, i - 1)]) / 2), 2);
const ruta = { x: E.map(p => p[0]), z: E.map(p => p[1]), y: YL, a: A, a2: A2, k: K, b: caida };

// El terreno en la misma rejilla que dibuja Strada: cada 2 m de ruta y en cada corte a los dos lados
const cerca = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < n; i += 4) { const q = (ruta.x[i] - x) ** 2 + (ruta.z[i] - z) ** 2; if (q < d) { d = q; k = i; } } for (let i = Math.max(0, k - 4), f = Math.min(n - 1, k + 4); i <= f; i++) { const q = (ruta.x[i] - x) ** 2 + (ruta.z[i] - z) ** 2; if (q < d) { d = q; k = i; } } return [Math.sqrt(d), k]; };
const sua = (a, b, q) => { q = Math.min(1, Math.max(0, (q - a) / (b - a))); return q * q * (3 - 2 * q); };
const filas = Math.floor((n - 1) / PASO_D) + 1, alturas = [];
for (let f = 0; f < filas; f++) for (const lado of [-1, 1]) for (const corte of CORTES) {
  const i = f * PASO_D, l = lado * corte, [x, z] = desviar(ruta, i, l), firme = YL[i] + l * caida[i], [d, k] = cerca(x, z);
  let y = m.altura(...alla(x, z)) - suelo;
  if (corte < 32) y = firme - .045 + (y - firme + .045) * sua(MEDIA - .1, MEDIA + .7, corte);
  // Donde la ruta da la vuelta, dos trozos de ladera cubren el mismo sitio: manda el del punto de la ruta más cercano y el otro se aparta por debajo
  if (corte - d > 2 && Math.abs(k - i) > 12) y -= Math.min(2.2, (corte - d) * .12) + 1.6 * (1 - sua(5, 14, d));
  alturas.push(y);
}

// Plantas medidas: x, z, altura en decímetros, clase, metro de la ruta y separación del eje (con signo)
const arboles = [], matas = [], caja = [Math.min(...X) - 150, Math.max(...X) + 150, Math.min(...Z) - 150, Math.max(...Z) + 150].map(q => Math.floor(q / 200));
const apuntar = (lista, tope, l, clase) => {
  for (let k = 0; k < l.length; k += 6) {
    const [x, z] = aqui(l[k], l[k + 2]), [d, i] = cerca(x, z); if (d > tope || d < MEDIA + .5 || i < 2 || i > n - 3) continue;
    const dx = x - ruta.x[i], dz = z - ruta.z[i], lat = dx * Math.cos(A[i]) + dz * Math.sin(A[i]);
    lista.push(Math.round(x * 10), Math.round(z * 10), Math.round((l[k + 1] - suelo) * 10), Math.round(l[k + 3] * 10), clase(k / 6), i - ANTES, Math.round(Math.sign(lat) * d * 100));
  }
};
for (let i = caja[0]; i <= caja[1]; i++) for (let j = caja[2]; j <= caja[3]; j++) {
  const o = medidosEn(m, i, j); if (!o) continue;
  apuntar(arboles, 150, o.arb.map((q, k) => k % 6 === 3 ? q * 8.3 : q), (k) => o.esp?.[k] === 2 ? 1 : 0);
  apuntar(matas, 60, o.mat.map((q, k) => k % 6 === 3 ? q * .85 : q), () => 2);
  o.orl?.forEach((l, k) => apuntar(matas, 60, l, () => k));
}

// Muros de piedra seca del monte, con la separación de verdad de la calzada medida
const muros = MONTE.cierres.filter(q => typeof q[0] === 'number' && /seca|piedra/.test(q[4])).map(([a, b, l, alto]) => [a - S0, b - S0, m.lateral(v, a, l), m.lateral(v, b, l), alto].map(q => +q.toFixed(2)));

const b64 = (T, l, e) => { const t = T.from(l, q => Math.round(q * e)), o = l.reduce((a, q) => Math.max(a, Math.abs(q * e)), 0); if (o > (T === Int16Array ? 32767 : 2147483647)) throw Error('No cabe: ' + o); return Buffer.from(t.buffer).toString('base64'); };
const o = { s0: S0, largo: LARGO, antes: ANTES, n, suelo: +suelo.toFixed(2), giro: +giro.toFixed(5), lado: LEJOS.lado, nl: LEJOS.n, muros };
writeFileSync(new URL('datos/tramo.js', import.meta.url), `// Generado por hacer-tramo.mjs: no tocar a mano.\nexport default ${JSON.stringify({ ...o,
  x: b64(Int32Array, ruta.x, 1e4), y: b64(Int32Array, ruta.y, 1e4), z: b64(Int32Array, ruta.z, 1e4), a: b64(Int32Array, ruta.a, 1e7), a2: b64(Int32Array, ruta.a2, 1e7), k: b64(Int32Array, ruta.k, 1e7), b: b64(Int32Array, ruta.b, 1e7),
  alturas: b64(Int16Array, alturas, 100), lejos: b64(Int16Array, lejos.map(y => y - suelo), 100), arboles: b64(Int16Array, arboles, 1), matas: b64(Int16Array, matas, 1) }, null, 1)};\n`);
console.log({ giro: (giro * 180 / Math.PI).toFixed(1), suelo: suelo.toFixed(1), arboles: arboles.length / 7, matas: matas.length / 7, filas, muros: muros.length, radioMin: (1 / Math.max(...K.slice(ANTES, ANTES + LARGO).map(Math.abs))).toFixed(0), pendMax: Math.max(...YL.slice(ANTES, ANTES + LARGO).map((y, i, l) => i ? Math.abs(y - l[i - 1]) : 0)).toFixed(3), alto: [Math.min(...alturas).toFixed(1), Math.max(...alturas).toFixed(1)] });

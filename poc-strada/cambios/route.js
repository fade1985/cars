// La ruta: sustituye a src/route.js de Strada. Ellos inventan la carretera y la montaña con ruido; aquí salen de los datos medidos (datos/tramo.js).
// Mantiene las mismas funciones, porque todo su motor pregunta por (d, l): metros de ruta y metros a la derecha del eje.
import { Vector3, MathUtils } from 'three';
import T from '../datos/tramo.js';
import { CORTES, MEDIA, PASO_D, desviar } from './perfil.js';

export const { clamp, lerp } = MathUtils;
export const mix = lerp, TAU = Math.PI * 2;
export const LENGTH = T.largo, CHUNK = 80, PAVE = MEDIA, RAIL = MEDIA + .9;
export const sections = [{ name: 'Riego de Lomba', label: 'Salida', start: 0 }, { name: 'El robledal', label: 'Bosque', start: LENGTH / 3 }, { name: 'El monte', label: 'Curvas', start: LENGTH * 2 / 3 }];
export const STAGE = LENGTH / sections.length, finishName = 'San Miguel de Lomba';
export const tunnels = [], bridges = [], towns = [], creeks = []; // en este tramo no hay nada de eso
export const forests = [[-500, 30], [105, 505], [860, 1600]]; // de src/margenes.js: dónde cierra el robledal. Cambia la bruma y los rayos de sol
export const muros = T.muros;

const leer = (s, Tipo, e) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); const t = new Tipo(u.buffer); return e === 1 ? t : Float64Array.from(t, q => q / e); };
const R = { x: leer(T.x, Int32Array, 1e4), y: leer(T.y, Int32Array, 1e4), z: leer(T.z, Int32Array, 1e4), a: leer(T.a, Int32Array, 1e7), a2: leer(T.a2, Int32Array, 1e7), k: leer(T.k, Int32Array, 1e7), b: leer(T.b, Int32Array, 1e7) };
const alturas = leer(T.alturas, Int16Array, 1), NC = CORTES.length, FILAS = alturas.length / (2 * NC);
export const arboles = leer(T.arboles, Int16Array, 1), matas = leer(T.matas, Int16Array, 1); // ver hacer-tramo.mjs
export const lejos = { lado: T.lado, n: T.nl, y: leer(T.lejos, Int16Array, 100) };

export const ranges = (d, arr, pad = 0) => { for (const a of arr) { if (d < a[0] - pad) return null; if (d <= a[1] + pad) return a; } return null; };
export function smooth(a, b, x) { const f = clamp((x - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); }
export function blend(d, list, pad) { const m = ranges(d, list, pad); return m ? smooth(-pad, 0, Math.min(d - m[0], m[1] - d)) : 0; }
export function random(seed) { let x = seed | 0; return () => { x = x + 0x6d2b79f5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (i) => { let k = Math.imul(i ^ 0x51b7028f, 0x68e31da4); k = Math.imul(k ^ (k >>> 14), 0x1b56c4e9); return ((k ^ k >>> 13) >>> 0) / 2147483648 - 1; };
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = smooth(0, 1, x - i), fz = smooth(0, 1, z - j), k = i + j * 9311; return mix(mix(hash(k), hash(k + 1), fx), mix(hash(k + 9311), hash(k + 9312), fx), fz); }
export const stageAt = (d) => clamp(Math.floor(d / STAGE), 0, sections.length - 1);
export function timeStr(t) {
  if (!(t >= 0) || !Number.isFinite(t)) return '–:––.–––'; const ms = Math.floor(t * 1000 + 1e-6);
  return String(Math.floor(ms / 60000)).padStart(2, '0') + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + String(ms % 1000).padStart(3, '0');
}

// Más allá de lo medido, la carretera sigue recta: nada de Strada que se coloque en el metro 20.000 acaba amontonado en la meta
const fin = T.n - 2;
const get = (A, d) => { const a = clamp(d + T.antes, 0, fin), i = Math.floor(a); return mix(A[i], A[i + 1], a - i); };
export const heading = (d) => get(R.a, d), altitude = (d) => get(R.y, d), curve = (d) => get(R.k, d), bank = (d) => get(R.b, d);
export const grade = (d) => altitude(d + .5) - altitude(d - .5);
const sobra = (d) => { const a = d + T.antes; return a < 0 ? a : a > fin ? a - fin : 0; };
export function roadPoint(d, l = 0, h = 0, target = new Vector3()) {
  const a = heading(d), e = sobra(d);
  return target.set(get(R.x, d) + l * Math.cos(a) + e * Math.sin(a), altitude(d) + h + l * bank(d), get(R.z, d) + l * Math.sin(a) - e * Math.cos(a));
}
export function direction(d, target = new Vector3()) { const a = heading(d); return target.set(Math.sin(a), grade(d), -Math.cos(a)).normalize(); }
export function sidePoint(d, l, h = 0, target = new Vector3()) {
  const q = clamp(l, -32, 32); roadPoint(d, q, h, target);
  if (l !== q) { const a = get(R.a2, d); target.x += (l - q) * Math.cos(a); target.z += (l - q) * Math.sin(a); }
  return target;
}

// Arroyo, nieve y túneles de Strada: aquí no hay
export const creekExtent = () => 0, creekWidth = () => 10.8, creekHead = (d) => altitude(d) - 3, drift = () => 0, tunnelShade = () => 0;

// Altura del terreno, de la rejilla medida. Justo en los cortes y en los metros pares es exacta; entre medias, la cara que se dibuja
export function terrainHeight(d, l) {
  const s = l < 0 ? 0 : NC, a = Math.min(Math.abs(l), CORTES[NC - 1]); if (a < CORTES[0]) return altitude(d) + bank(d) * l - .045;
  let k = 0; while (k < NC - 2 && CORTES[k + 1] < a) k++;
  const v = (a - CORTES[k]) / (CORTES[k + 1] - CORTES[k]), f = clamp((d + T.antes) / PASO_D, 0, FILAS - 1.001), i = Math.floor(f), w = f - i, p = i * 2 * NC + s + k, q = p + 2 * NC;
  const y = mix(mix(alturas[p], alturas[p + 1], v), mix(alturas[q], alturas[q + 1], v), w) / 100;
  const r = smooth(3.2, 7, a) * (1 - smooth(28, 32, a)); // el láser deja la ladera lisa: un poco de irregularidad donde se ve de cerca
  return r ? y + r * (.11 * noise(d * .31, l * .42) + .055 * noise(d * .83, l * .97)) : y;
}
export function groundPoint(d, l, h = 0) { const v = sidePoint(d, l); v.y = terrainHeight(d, l) + h; return v; }

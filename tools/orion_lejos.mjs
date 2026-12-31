// Carrocería sencilla para ver el coche de lejos, y malla aligerada del Orion. La llaman tools/orion.py y tools/civic.py: lee la malla por la entrada
// (vértices y triángulos, uint32; luego posición, normal y uv, float32) y devuelve los triángulos que quedan, sobre los mismos vértices.
import { readFileSync, writeSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js';

const [quedan, error, normal = .5, uv = 1] = process.argv.slice(2).map(Number); await S.ready;
const b = readFileSync(0), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(a, 0, 2);
const I = new Uint32Array(a, 8, t * 3), P = new Float32Array(a, 8 + t * 12, n * 3), A = new Float32Array(a, 8 + t * 12 + n * 12, n * 5);
const [r, e] = S.simplifyWithAttributes(I, P, 3, A, 5, [normal, normal, normal, uv, uv], null, quedan * 3, error, ['ErrorAbsolute']);
console.error(`de lejos: ${t} -> ${r.length / 3} triángulos, se aparta ${(e * 1000).toFixed(1)} mm`);
for (let k = 0, s = new Uint8Array(r.buffer, r.byteOffset, r.byteLength); k < s.length;) k += writeSync(1, s, k);

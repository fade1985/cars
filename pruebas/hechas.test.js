import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Mundo } from '../src/mundo.js';
import { ZONAS } from '../src/zonas.js';
import { asentar } from '../src/asentar.js';
import { levantar } from '../src/calle.js';
import { empaquetar, desempaquetar } from '../src/hechas.js';

test('las calles ya hechas son las mismas que se levantarían en el momento', async () => {
  const { dir, detalle } = ZONAS.find(z => z.detalle), lee = (f, T) => { const b = readFileSync(new URL('../public/datos/' + dir + f, import.meta.url)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const m = new Mundo(JSON.parse(readFileSync(new URL('../public/datos/' + dir + 'mundo.json', import.meta.url))), lee('relieve.bin', Uint16Array), lee('mascaras.bin', Uint8Array), lee('franja.bin', Int16Array), lee('cuneta.bin', Int16Array)); for (const d of detalle) asentar(m, d);
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]); const una = levantar(m), otra = desempaquetar(empaquetar(una, MeshoptEncoder), MeshoptDecoder); let tri = 0;
  assert.equal(otra.length, una.length); assert.ok(una.length > 40);
  una.forEach((a, k) => { const b = otra[k]; assert.equal(b.k, a.k); assert.equal(b.i.length, a.i.length); tri += a.i.length / 3;
    const lejos = (n) => { let d = 0; assert.equal(b[n].length, a[n].length); for (let i = 0; i < a[n].length; i++) d = Math.max(d, Math.abs(a[n][i] - b[n][i])); return d; };
    assert.ok(lejos('p') < .001 && lejos('u') < .001 && lejos('n') < .0001 && lejos('c') === 0, `${a.k}: ${['p', 'u', 'n', 'c'].map(lejos)}`);
    const orden = (t, i) => { const q = [t[i], t[i + 1], t[i + 2]], j = q.indexOf(Math.min(...q)); return `${q[j]},${q[(j + 1) % 3]},${q[(j + 2) % 3]}`; }; // al comprimir se puede empezar cada triángulo por otra esquina, pero sin darle la vuelta
    for (let i = 0; i < a.i.length; i += 3) if (orden(a.i, i) !== orden(b.i, i)) assert.fail(`${a.k}: cambia el triángulo ${i / 3}`);
  });
  assert.ok(tri > 200000, `solo ${tri} triángulos`);
});

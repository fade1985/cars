import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRitmo } from '../src/ritmo.js';
import { Fisica } from '../src/fisica.js';

for (const [hz, fps] of [[60, 60], [75, 75], [120, 60], [144, 72], [165, 82.5], [240, 60]]) test(`a ${hz} Hz se dibuja a ${fps} fps con intervalos iguales`, () => {
  const toca = crearRitmo(60), t = []; for (let i = 0; i < hz * 5; i++) { const a = i * 1000 / hz + Math.sin(i * 7) * .2; if (toca(a) && i > hz) t.push(a); }
  const d = t.slice(1).map((v, i) => v - t[i]); for (const x of d) assert.ok(Math.abs(x - 1000 / fps) < .5, `${x.toFixed(1)} ms`);
});

for (const hz of [60, 90, 120]) test(`con mínimo 30, a ${hz} Hz salen 30 fps fijos`, () => {
  const toca = crearRitmo(30), t = []; for (let i = 0; i < hz * 5; i++) { const a = i * 1000 / hz; if (toca(a) && i > hz) t.push(a); }
  for (const x of t.slice(1).map((v, i) => v - t[i])) assert.ok(Math.abs(x - 1000 / 30) < .5, `${x.toFixed(1)} ms`);
});

test('el coche dibujado avanza lo mismo en cada fotograma aunque la física vaya a pasos', () => {
  const f = new Fisica({ altura: () => 0, cerca: () => [{ d: 0 }], medio: 1e6 }); f.vz = -38; f.avanzar(.05, { giro: 0, gas: 0, freno: 0 });
  let z = f.vista().z, crudo = f.z, peor = 0, peorCrudo = 0;
  for (let i = 0; i < 200; i++) { f.avanzar(1 / 72, { giro: 0, gas: 0, freno: 0 }); const v = -f.vz / 72, n = f.vista().z; peor = Math.max(peor, Math.abs((z - n) / v - 1)); peorCrudo = Math.max(peorCrudo, Math.abs((crudo - f.z) / v - 1)); z = n; crudo = f.z; }
  assert.ok(peor < .01, `salta un ${(peor * 100).toFixed(1)} %`); assert.ok(peorCrudo > .1);
  f.colocar(5, 5, 0); assert.equal(f.vista().z, 5);
});

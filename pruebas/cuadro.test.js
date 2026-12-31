import test from 'node:test';
import assert from 'node:assert/strict';
import { aVel, rodillos } from '../src/samurai.js';

test('la aguja del Samurai cae en las marcas de la foto y nunca retrocede', () => {
  for (const [v, a] of [[0, -119], [10, -114.4], [20, -99.5], [60, -19.5], [80, 20.5], [120, 98.6]]) assert.ok(Math.abs(aVel(v) - a) < 1.2, `${v} km/h: ${aVel(v)}`);
  for (let v = 1; v <= 160; v++) assert.ok(aVel(v) >= aVel(v - 1), `retrocede a ${v} km/h`);
});
test('los rodillos marcan los kilómetros y arrastran al de al lado al pasar del 9', () => {
  assert.deepEqual(rodillos(818800, 6), [8, 1, 8, 8, 0, 0]);
  const r = rodillos(199.5, 4); assert.deepEqual(r.map(x => +x.toFixed(3)), [0, 1.5, 9.5, 9.5]);
});

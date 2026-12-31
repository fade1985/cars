import test from 'node:test';
import assert from 'node:assert/strict';
import { aRpm, consumo, SIETE } from '../src/pantallas.js';
import { CIVIC } from '../src/fisica.js';

test('la aguja del Civic cae en las marcas de la foto y no se pasa del 8', () => {
  for (const [v, a] of [[0, -133.8], [2000, -66.5], [4000, .5], [6000, 67.4]]) assert.ok(Math.abs(aRpm(v) - a) < 1, `${v} rpm: ${aRpm(v)}`);
  assert.equal(aRpm(9500), aRpm(8000)); assert.ok(aRpm(CIVIC.corte) > aRpm(6800), 'el corte cae en la zona roja');
});
test('cada cifra de la velocidad se escribe con segmentos distintos', () => {
  const l = SIETE.map(t => [...t].sort().join('')); assert.equal(new Set(l).size, 10); assert.equal(l[8], 'abcdefg'); assert.equal(l[1], 'bc');
});
test('el consumo no se dispara parado, corta al soltar el gas y sube al pisar', () => {
  assert.equal(consumo(900, 0, 0), 0); assert.equal(consumo(3000, 80, 0), 0); assert.equal(consumo(6000, 10, 1), 20);
  const crucero = consumo(2600, 90, .2); assert.ok(crucero > 3 && crucero < 8, `${crucero}`); assert.ok(consumo(2600, 90, 1) > crucero);
});

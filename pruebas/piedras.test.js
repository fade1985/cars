import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mundo } from '../src/mundo.js';
import { ZONAS } from '../src/zonas.js';
import { asentar } from '../src/asentar.js';
import { azar } from '../src/mundo.js';
import { colocar } from '../src/piedras.js';

test('los muros de piedra seca llevan sus piedras, apoyadas y fuera de la calzada', () => {
  const { dir, detalle } = ZONAS.find(z => z.detalle), lee = (f, T) => { const b = readFileSync(new URL('../public/datos/' + dir + f, import.meta.url)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const m = new Mundo(JSON.parse(readFileSync(new URL('../public/datos/' + dir + 'mundo.json', import.meta.url))), lee('relieve.bin', Uint16Array), lee('mascaras.bin', Uint8Array), lee('franja.bin', Int16Array), lee('cuneta.bin', Int16Array)); for (const d of detalle) asentar(m, d);
  const r = azar(43); let muros = 0, piedras = 0, encima = 0;
  for (const K of m.calles) for (const c of K.cierres) if (c.tipo === 'seca') {
    const l = colocar(m, K.v, c, r); muros++; piedras += l.length; assert.ok(l.length > 3, `muro sin piedras: ${JSON.stringify(c).slice(0, 80)}`);
    for (const [M, , , suelo, , cielo] of l) { const e = M.elements; assert.ok(e.every(Number.isFinite)); assert.ok(e[13] > suelo - .5 && e[13] < suelo + c.alto + 1.6, `piedra a ${(e[13] - suelo).toFixed(2)} m del suelo`); if (cielo === 2 && m.cerca(e[12], e[14], 8).some(p => p.d < p.m - .05)) encima++; }
  }
  assert.ok(muros > 90 && piedras > 15000 && piedras < 45000, `${muros} muros, ${piedras} piedras`); assert.equal(encima, 0, `${encima} piedras caídas en la calzada`);
});

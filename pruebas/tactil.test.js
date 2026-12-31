import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { giroDe } from '../src/tactil.js';
import { Mundo } from '../src/mundo.js';
import { ZONAS } from '../src/zonas.js';
import { Fisica } from '../src/fisica.js';
import { asentar } from '../src/asentar.js';
import { proximaFrenada } from '../src/piloto.js';

test('la banda gira hacia el lado del dedo, con centro muerto y tope', () => {
  assert.equal(giroDe(100, 0, 200), 0); assert.equal(giroDe(104, 0, 200), 0);
  assert.equal(giroDe(5, 0, 200), 1); assert.equal(giroDe(-300, 0, 200), 1); assert.equal(giroDe(400, 0, 200), -1);
  let antes = 2; for (let x = 0; x <= 200; x += 5) { const g = giroDe(x, 0, 200); assert.ok(g <= antes); assert.ok(Math.abs(g + giroDe(200 - x, 0, 200)) < 1e-9); antes = g; }
});

const lee = (f) => readFileSync(new URL('../public/datos/' + f, import.meta.url));
const entero = (b) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const zonas = ZONAS.map(({ dir, detalle, medidos }) => { const b = lee(dir + 'relieve.bin'), m = new Mundo(JSON.parse(lee(dir + 'mundo.json')), new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), new Uint8Array(lee(dir + 'mascaras.bin')), medidos && entero(lee(dir + 'franja.bin')), medidos && entero(lee(dir + 'cuneta.bin'))); for (const d of detalle || []) asentar(m, d); return m; });

for (const mundo of zonas) for (const r of mundo.rutas) test(`se puede conducir con el dedo en ${r.nombre}`, () => {
  const f = new Fisica(mundo), p = mundo.punto(r.via, r.ini, 1.6); f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz));
  let s = r.ini, t = 0, lejos = 0, dedo = 100, o = {};
  for (let i = 0; s < r.fin && t < 600; i++, t += 1 / 60) {
    if (i % 9 === 0) { // decide cada 0,15 s y pone el dedo donde cree, con un error de hasta 6 píxeles
      const v = Math.max(0, f.velocidad), q = mundo.punto(r.via, s + 5 + v * .6, 1.2), marcha = v > 3 ? Math.atan2(-f.vx, -f.vz) : f.rumbo;
      const a = Math.atan2(-(q.x - f.x), -(q.z - f.z)) - marcha, e = proximaFrenada(mundo, r.via, s, v).exige;
      dedo = 100 - Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 2.6)) * 80 + Math.sin(i * 12.9) * 6;
      o = { gas: e < 2.5 ? 1 : 0, freno: e > 3.6 ? 1 : 0, mano: false, fino: false, dedo: true };
    }
    o.giro = giroDe(dedo, 0, 200); f.avanzar(1 / 60, o);
    const q = mundo.cerca(f.x, f.z).filter(c => c.v === r.via && Math.abs(c.s - s) < 45).sort((a, b) => a.d - b.d)[0];
    if (!q) { lejos = 99; break; } s = q.s; lejos = Math.max(lejos, q.d);
  }
  console.log(`${r.nombre} con el dedo: ${t.toFixed(0)} s, desvío máx ${lejos.toFixed(1)} m`);
  assert.ok(s >= r.fin, `se quedó en ${s.toFixed(0)}`); assert.ok(lejos < 9);
});

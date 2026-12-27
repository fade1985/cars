import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mundo } from '../src/mundo.js';
import { Fisica } from '../src/fisica.js';
import { pilotar, guiar, proximaFrenada } from '../src/piloto.js';

const lee = (f) => readFileSync(new URL('../public/datos/' + f, import.meta.url));
const b = lee('relieve.bin');
const mundo = new Mundo(JSON.parse(lee('mundo.json')), new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), new Uint8Array(lee('mascaras.bin')));

test('las rutas miden unos 5 km', () => {
  for (const r of mundo.rutas) assert.ok(r.fin - r.ini > 4900 && r.fin - r.ini < 6300, r.nombre);
});

test('el suelo coincide con la calzada y la malla queda por debajo', () => {
  for (const v of mundo.vias) for (let s = 30; s < v.largo - 30; s += 23) for (const lat of [-3, 0, 3]) {
    const p = mundo.punto(v, s, lat), h = mundo.altura(p.x, p.z);
    assert.ok(Math.abs(h - p.y) < .45, `${v.ref} s=${s} lat=${lat}: ${(h - p.y).toFixed(2)}`);
    assert.ok(mundo.altura(p.x, p.z, 2.5) < h - .1);
  }
});

test('gira hacia donde se le pide y frena', () => {
  const f = new Fisica(mundo), v = mundo.rutas[0].via, p = mundo.punto(v, 5000);
  f.colocar(p.x, p.z, 0); const m = { altura: () => 0, cerca: () => [{ d: 0 }], medio: 4000 }; f.m = m; f.y = 0;
  const go = (t, o) => { for (let i = 0; i < t * 60; i++) f.avanzar(1 / 60, { giro: 0, gas: 0, freno: 0, mano: false, ...o }); };
  let t = 0; while (f.velocidad < 100 / 3.6 && t < 30) { go(.1, { gas: 1 }); t += .1; }
  assert.ok(t > 5 && t < 12, `0-100 en ${t.toFixed(1)} s`);
  const r0 = f.rumbo; go(1, { giro: 1, gas: .3 }); assert.ok(f.rumbo > r0 + .2, 'izquierda');
  go(6, { freno: 1 }); assert.ok(f.velocidad < 1);
  go(30, { gas: 1 }); assert.ok(f.velocidad * 3.6 > 150 && f.velocidad * 3.6 < 230, 'punta ' + f.velocidad * 3.6);
});

for (const r of mundo.rutas) test(`el piloto automático completa ${r.nombre}`, () => {
  const f = new Fisica(mundo), p = mundo.punto(r.via, r.ini, 1.5);
  f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz));
  let s = r.ini, t = 0, lejos = 0, vmax = 0, aire = 0;
  while (s < r.fin && t < 600) {
    f.avanzar(1 / 60, pilotar(f, mundo, r.via, s)); t += 1 / 60;
    for (const q of mundo.cerca(f.x, f.z)) if (q.v === r.via && Math.abs(q.s - s) < 40) { s = q.s; lejos = Math.max(lejos, q.d); }
    vmax = Math.max(vmax, f.velocidad); aire += f.aire ? 1 / 60 : 0;
  }
  console.log(`${r.nombre}: ${t.toFixed(0)} s, punta ${(vmax * 3.6).toFixed(0)} km/h, desvío máx ${lejos.toFixed(1)} m, en el aire ${aire.toFixed(1)} s`);
  assert.ok(s >= r.fin, `se quedó en ${s.toFixed(0)}`); assert.ok(lejos < 6.5);
});

for (const r of mundo.rutas) test(`a fondo y sin frenar te sales en ${r.nombre}, con aviso previo`, () => {
  const f = new Fisica(mundo), p = mundo.punto(r.via, r.ini, 1.6);
  f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz));
  let s = r.ini, avisado = false, fuera = false;
  for (let t = 0; t < 120 && !fuera && s < r.fin; t += 1 / 60) {
    f.avanzar(1 / 60, { giro: guiar(f, mundo, r.via, s), gas: 1, freno: 0, mano: false, fino: true });
    const q = mundo.cerca(f.x, f.z).filter(c => c.v === r.via && Math.abs(c.s - s) < 45).sort((a, b) => a.d - b.d)[0];
    if (!q || q.d > 6.2) fuera = true; else { s = Math.max(s, q.s); avisado ||= proximaFrenada(mundo, r.via, s, f.velocidad).exige > 3.6; }
  }
  assert.ok(fuera, 'no se salió'); assert.ok(avisado, 'no hubo aviso');
});

for (const r of mundo.rutas) test(`se puede conducir a mano con teclas en ${r.nombre}`, () => {
  const f = new Fisica(mundo), p = mundo.punto(r.via, r.ini, 1.6);
  f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz));
  let s = r.ini, t = 0, lejos = 0, o = {};
  for (let i = 0; s < r.fin && t < 600; i++, t += 1 / 60) {
    if (i % 9 === 0) { // reflejos de persona: decide cada 0,15 s y las teclas son todo o nada
      const v = Math.max(0, f.velocidad), q = mundo.punto(r.via, s + 5 + v * .6, 1.2), marcha = v > 3 ? Math.atan2(-f.vx, -f.vz) : f.rumbo;
      const a = Math.atan2(-(q.x - f.x), -(q.z - f.z)) - marcha, falta = 2 * v * Math.sin(a) / (5 + v * .6) - f.giro, e = proximaFrenada(mundo, r.via, s, v).exige;
      o = { giro: Math.abs(falta) < .05 ? 0 : Math.sign(falta), gas: e < 2.5 ? 1 : 0, freno: e > 3.6 ? 1 : 0, mano: false, fino: false };
    }
    f.avanzar(1 / 60, o);
    const q = mundo.cerca(f.x, f.z).filter(c => c.v === r.via && Math.abs(c.s - s) < 45).sort((a, b) => a.d - b.d)[0];
    if (!q) { lejos = 99; break; } s = q.s; lejos = Math.max(lejos, q.d);
  }
  console.log(`${r.nombre} a mano: ${t.toFixed(0)} s, desvío máx ${lejos.toFixed(1)} m`);
  assert.ok(s >= r.fin, `se quedó en ${s.toFixed(0)}`); assert.ok(lejos < 9);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mundo, SEPARA } from '../src/mundo.js';
import { LOMBA, TIPOS, margenEn } from '../src/margenes.js';
import { ZONAS } from '../src/zonas.js';
import { Fisica, COCHE, ORION, CIVIC, SAMURAI, conducir } from '../src/fisica.js';
import { asentar, enCalle } from '../src/asentar.js';
import { leerMedidos, medidosEn } from '../src/medidos.js';
import { chocarVia } from '../src/via.js';
import { pilotar, guiar, proximaFrenada, situar } from '../src/piloto.js';
import * as THREE from 'three';
import { Hierba } from '../src/vegetacion.js';
import { Rodal, recortar } from '../src/recorte.js';

const lee = (f) => readFileSync(new URL('../public/datos/' + f, import.meta.url));
const entero = (b) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const zonas = ZONAS.map(({ dir, detalle, medidos }) => { const b = lee(dir + 'relieve.bin'), m = new Mundo(JSON.parse(lee(dir + 'mundo.json')), new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), new Uint8Array(lee(dir + 'mascaras.bin')), medidos && entero(lee(dir + 'franja.bin')), medidos && entero(lee(dir + 'cuneta.bin'))); for (const d of detalle || []) asentar(m, d); return m; });
const mundo = zonas[0], rutas = zonas.flatMap(m => m.rutas.map(r => [r, m]));

test('las rutas miden unos 5 km', () => {
  for (const [r] of rutas) assert.ok(r.fin - r.ini > 4400 && r.fin - r.ini < 6300, r.nombre);
});

test('el suelo coincide con la calzada y la malla queda por debajo', () => {
  for (const mundo of zonas) for (const v of mundo.vias) for (let s = 30; s < v.largo - 30; s += 23) for (const k of [-.88, 0, .88]) {
    const lat = k * mundo.semi(v, s), p = mundo.punto(v, s, lat), h = mundo.altura(p.x, p.z);
    assert.ok(Math.abs(h - p.y) < .45, `${v.ref} s=${s} lat=${lat}: ${(h - p.y).toFixed(2)}`);
    assert.ok(mundo.altura(p.x, p.z, 2.5) < h - .1);
  }
});

test('la carretera a San Miguel tiene el ancho y el relieve medidos', () => {
  const m = zonas[1], v = m.rutas[0].via, q = {}, de = (a, b) => Array.from(v.medio.slice(a / v.paso | 0, b / v.paso | 0));
  assert.ok(de(850, 2580).every(a => a > 2.45 && a < 3.1), 'unos 5,4 m de asfalto hasta Barrio'); assert.ok(de(2660, 3330).every(a => a > 1.9 && a < 2.5), 'y unos 4,6 m desde allí'); assert.ok(de(20, 80).every(a => a > 3) && de(700, 760).every(a => a > 2.95), 'la plaza y la calle Barrero, más anchas'); assert.ok(Math.min(...de(3500, 3560)) < 2, 'el estrechamiento de Riego');
  assert.equal(m.semi(zonas[0].rutas[0].via, 500), zonas[0].rutas[0].via.medio[0]); assert.ok(m.fino.size > 200);
  const y = (s, l) => { m.punto(v, s, l, q); return m.altura(q.x, q.z) - q.y; }; assert.ok(y(3070, 8) > 1.5 && y(3070, -10) < -.7, 'en el robledal, talud a la derecha y caída a la izquierda');
  assert.ok(y(600, 6) > 2, 'el talud de roca de la calle Barrero'); assert.ok(y(2700, -5) < -.3, 'la cuneta pasado el cruce de Barrio');
  const cae = (s) => m.punto(v, s, 2).y - m.punto(v, s, -2).y; let mayor = 0; for (let s = 30; s < 4540; s += 5) { mayor = Math.max(mayor, Math.abs(cae(s)) / 4); assert.ok(Math.abs(cae(s)) / 4 < .14, `peralte imposible en s=${s}`); } assert.ok(mayor > .05, 'las curvas llevan peralte');
  for (let s = 10; s < 4690; s += 7) for (const l of [-3.4, 3.4]) { const p = m.anotado(v, s, l), c = m.cerca(p.x, p.z, 8).filter(c => c.v === v).sort((a, b) => a.d - b.d)[0]; assert.ok(Math.abs(c.d - c.m) < .1, `el borde anotado cae en el borde: s=${s}`); }
});

test('los árboles medidos quedan fuera de la calzada y de las casas', () => {
  const m = zonas[1], b = lee('lomba/arboles.bin'); m.medidos = leerMedidos(new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
  let n = 0;
  for (let i = -12; i < 12; i++) for (let j = -12; j < 10; j++) {
    const t = medidosEn(m, i, j); if (!t) continue;
    for (const l of [t.arb, t.mat]) for (let k = 0; k < l.length; k += 6) {
      const [x, y, z, tam] = l.slice(k, k + 4); n++;
      assert.ok(tam > .3 && tam <= 2.1 && Math.abs(y - m.altura(x, z)) < .01);
      assert.ok(!m.cerca(x, z, 12).some(p => p.d < p.m + 1.6), `en la calzada: ${x}, ${z}`);
      for (const e of m.casasCerca(x, z)) { if (e.objeto) continue; const c = Math.cos(e.ang), s = Math.sin(e.ang), dx = x - e.x, dz = z - e.z; assert.ok(Math.abs(dx * c + dz * s) > e.a / 2 || Math.abs(dz * c - dx * s) > e.b / 2, `en una casa: ${x}, ${z}`); }
    }
  }
  assert.ok(n > 60000, `solo ${n}`);
});

test('en los márgenes revisados las plantas del láser quedan fuera del asfalto y de lo pavimentado', () => {
  const m = zonas[1], lee16 = (f, T) => { const b = lee('lomba/' + f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, d = lee16('margen.bin', Int16Array); assert.equal(d.length, 2 + (d[0] + d[1]) * 3); assert.ok(d[0] > 1000 && d[1] > 3000);
  m.margen = LOMBA; m.medidos = leerMedidos(lee16('arboles.bin', Uint16Array), d); let arb = 0, mat = 0;
  for (let i = -12; i < 12; i++) for (let j = -12; j < 10; j++) {
    const t = medidosEn(m, i, j); if (!t) continue;
    for (const [l, aire] of [[t.arb, 1.2], ...(t.orl || []).map(l => [l, .4])]) for (let k = 0; k < l.length; k += 6) {
      const [x, y, z] = l.slice(k, k + 3), c = m.cerca(x, z, 14).sort((a, b) => a.d - b.d)[0]; assert.ok(l.slice(k, k + 6).every(Number.isFinite)); assert.ok(Math.abs(y - m.altura(x, z)) < .01); if (!c || c.d > c.m + 13) continue;
      assert.ok(c.d > c.m + aire, `en la calzada: ${x}, ${z}`); if (enCalle(m, x, z) === 2) assert.fail(`en lo pavimentado: ${x}, ${z}`); if (margenEn(m, c.v, c.s, c.lat)) l === t.arb ? arb++ : mat++;
    }
  }
  assert.ok(arb > 700 && mat > 2500, `${arb} árboles y ${mat} matas`); delete m.margen;
  LOMBA.tramos.forEach(([s, a, b], i) => assert.ok((!i || s > LOMBA.tramos[i - 1][0]) && TIPOS[a] && TIPOS[b], `tramo ${s}`)); for (const t of Object.values(TIPOS)) { assert.equal(t.suelo.length, SEPARA.length); assert.ok(Math.abs(t.plantas.reduce((a, b) => a + b) - 1) < 1e-9); }
});

test('los puentes van por encima del agua y el río solo baja', () => {
  let n = 0;
  for (const m of zonas) {
    for (const { puntos: p } of m.rios) for (let i = 4; i < p.length; i += 3) assert.ok(p[i] <= p[i - 3] + .011);
    for (const v of m.vias) for (const [a, b] of v.puentes) { n++; const p = m.punto(v, (a + b) / 2), agua = m.nivelEn(p.x, p.z); assert.ok(Math.abs(m.altura(p.x, p.z) - p.y) < .1); assert.ok(p.y - agua > 1.5, 'gálibo'); assert.ok(m.altura(p.x, p.z, 2.5) < agua, 'el cauce queda bajo el agua'); }
  }
  assert.equal(n, 2);
});

for (const [i, nombre] of ['El Puente', 'las afueras', 'las fincas', 'Barrio', 'el barrio viejo', 'Riego', 'San Miguel', 'la subida', 'el robledal', 'el monte'].entries()) test(`en ${nombre} nada invade la calzada, los edificios no se pisan y se cruza sin tocar nada`, () => {
  const m = zonas[1], { v, D, casas, palos, arboles } = m.calles[i], [ini, fin] = [[22, 380], [340, 680], [1460, 2235], [2200, 2690], [2680, 3050], [3170, 3750], [4215, 4655], [640, 1490], [3010, 3200], [3720, 4245]][i], q = {};
  for (const w of m.vias) for (let s = 0; s < w.largo; s += 1) for (const k of [-1, 0, 1]) { const l = k * (m.semi(w, s) + .1); // la calzada entera
    m.punto(w, s, l, q);
    for (const e of m.casasCerca(q.x, q.z)) { if (!e.hecha) continue; const c = Math.cos(e.ang), n = Math.sin(e.ang), dx = q.x - e.x, dz = q.z - e.z; assert.ok(Math.abs(dx * c + dz * n) > e.a / 2 || Math.abs(-dx * n + dz * c) > e.b / 2, `${w.ref} s=${s} lat=${l}: ${JSON.stringify(e)}`); }
    for (const [x, z, k] of palos) assert.ok(Math.hypot(q.x - x, q.z - z) > k + .2, `poste en ${w.ref} s=${s}`);
  }
  const pisa = (A, B) => { // cuánto se meten una huella en otra
    const esq = (e) => { const c = Math.cos(e.ang), n = Math.sin(e.ang); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e.x + (i * e.a * c - j * e.b * n) / 2, e.z + (i * e.a * n + j * e.b * c) / 2]); };
    return Math.min(...[A, B].flatMap(E => [0, Math.PI / 2].map(k => { const c = Math.cos(E.ang + k), n = Math.sin(E.ang + k), a = esq(A).map(p => p[0] * c + p[1] * n), b = esq(B).map(p => p[0] * c + p[1] * n); return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)); })));
  };
  for (const A of m.edificios.filter(e => e.escalera && casas.some(c => Math.hypot(c.x - e.x, c.z - e.z) < 15))) for (const B of m.edificios) if (A !== B && B.objeto) assert.ok(pisa(A, B) < .15, `una valla atraviesa la escalera: ${JSON.stringify([A, B])}`);
  const lejos = 80, hechas = m.edificios.filter(e => e.hecha && casas.some(c => Math.hypot(c.x - e.x, c.z - e.z) < lejos)); assert.equal(casas.length, D.edificios.length);
  for (const A of hechas) for (const B of m.edificios) if (A !== B && !(A.objeto && B.objeto) && !(A.bloque && A.bloque === B.bloque)) assert.ok(pisa(A, B) < .6, `se pisan ${pisa(A, B).toFixed(1)} m: ${JSON.stringify([A, B])}`);
  for (const [s, l] of [[[60, -8], [150, 6], [60, 5]], [[500, -4.5], [580, -4.2]], [[1488, 6], [2100, 5]], [[2350, 5], [2490, -8], [2403, -18]], [[2855, 9], [2814, 15], [2749, -17]], [[3515, -8], [3560, 8]], [[4286, 7], [4576, -9], [4496, -20]], [[935, 7], [1200, 7]], [[3107, 10]], [[3848, 7], [4048, 9]]][i]) { m.anotado(v, s, l, q); assert.equal(enCalle(m, q.x, q.z), 2, `s=${s} lat=${l}`); } m.punto(v, 1000, 6, q); assert.equal(enCalle(m, q.x, q.z), 0);
  if (D.ribera) assert.ok(arboles.filter(a => a.tipo === 'chopo').length > 20, 'ribera');
  for (const lado of [-1.6, 1.6]) { const f = new Fisica(m), p = m.punto(v, ini, lado); let golpes = 0; f.obstaculos = (x, z, r, g) => chocarVia(m, x, z, r, (...a) => { golpes++; g(...a); }); f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz)); let s = ini;
    for (let t = 0; s < fin && t < 120; t += 1 / 60) { f.avanzar(1 / 60, pilotar(f, m, v, s)); for (const c of m.cerca(f.x, f.z)) if (c.v === v && Math.abs(c.s - s) < 40) s = c.s; } assert.ok(s >= fin && !golpes, `${golpes} golpes, s=${s}`); }
});

test('gira hacia donde se le pide y frena', () => {
  const f = new Fisica(mundo), v = mundo.rutas[0].via, p = mundo.punto(v, 5000);
  f.colocar(p.x, p.z, 0); const m = { altura: () => 0, cerca: () => [{ d: 0 }], medio: 4000 }; f.m = m; f.y = 0;
  const go = (t, o) => { for (let i = 0; i < t * 60; i++) f.avanzar(1 / 60, { giro: 0, gas: 0, freno: 0, mano: false, ...o }); };
  let t = 0; while (f.velocidad < 100 / 3.6 && t < 30) { go(.1, { gas: 1 }); t += .1; }
  assert.ok(t > 10 && t < 13.5, `0-100 en ${t.toFixed(1)} s`);
  const r0 = f.rumbo; go(1, { giro: 1, gas: .3 }); assert.ok(f.rumbo > r0 + .2, 'izquierda');
  go(6, { freno: 1 }); assert.ok(f.velocidad < 1);
  go(90, { gas: 1 }); assert.ok(f.velocidad * 3.6 > 165 && f.velocidad * 3.6 < 185, // Orion 1.6i de 90 CV
    'punta ' + f.velocidad * 3.6);
});

test('el Civic corre como la ficha del 1.8 i-VTEC, y al volver al Orion no queda nada suyo', () => {
  conducir(CIVIC); try {
    const f = new Fisica(mundo); f.colocar(0, 0, 0); f.m = { altura: () => 0, cerca: () => [{ d: 0 }], medio: 4000 }; f.y = 0;
    const go = (t, o) => { for (let i = 0; i < t * 60; i++) f.avanzar(1 / 60, { giro: 0, gas: 0, freno: 0, mano: false, ...o }); };
    let t = 0; while (f.velocidad < 100 / 3.6 && t < 30) { go(.1, { gas: 1 }); t += .1; }
    assert.ok(t > 8 && t < 10, `0-100 en ${t.toFixed(1)} s`); // 8,9 s
    go(120, { gas: 1 }); assert.ok(f.velocidad * 3.6 > 198 && f.velocidad * 3.6 < 212, 'punta ' + f.velocidad * 3.6); assert.equal(f.marcha, 5, 'llega en sexta'); // 205 km/h
    const r0 = f.rumbo; go(8, { freno: 1 }); assert.ok(f.velocidad < 1); go(3, { gas: .5 }); go(1, { giro: 1, gas: .3 }); assert.ok(f.rumbo > r0 + .1, 'gira a la izquierda');
  } finally { conducir(); }
  assert.deepEqual(COCHE, ORION);
});

test('el Samurai corre lo que daba el 1.3, empuja con las cuatro ruedas y no deja nada suyo al cambiar', () => {
  conducir(SAMURAI); try {
    const f = new Fisica(mundo); f.colocar(0, 0, 0); f.m = { altura: () => 0, cerca: () => [{ d: 0 }], medio: 4000 }; f.y = 0;
    const go = (t, o) => { for (let i = 0; i < t * 60; i++) f.avanzar(1 / 60, { giro: 0, gas: 0, freno: 0, mano: false, ...o }); };
    let t = 0; while (f.velocidad < 100 / 3.6 && t < 60) { go(.1, { gas: 1 }); t += .1; }
    assert.ok(t > 16 && t < 26, `0-100 en ${t.toFixed(1)} s`);
    go(90, { gas: 1 }); assert.ok(f.velocidad * 3.6 > 120 && f.velocidad * 3.6 < 138, 'punta ' + f.velocidad * 3.6);
    const r0 = f.rumbo; go(8, { freno: 1 }); assert.ok(f.velocidad < 1); go(3, { gas: .5 }); go(1, { giro: 1, gas: .3 }); assert.ok(f.rumbo > r0 + .1, 'gira a la izquierda');
  } finally { conducir(); }
  assert.deepEqual(COCHE, ORION);
});

for (const [r, mundo] of rutas) test(`el piloto automático completa ${r.nombre}`, () => {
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

for (const [r, mundo] of rutas) test(`a fondo y sin frenar te sales en ${r.nombre}, con aviso previo`, () => {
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

for (const [r, mundo] of rutas) test(`se puede conducir a mano con teclas en ${r.nombre}`, () => {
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

for (const mundo of zonas) for (const a of mundo.atajos) for (const vuelta of [false, true]) test(`se conduce entero el atajo de la calle de arriba${vuelta ? ', también al revés' : ''}`, () => {
  const via = a.madre, pts = [], mete = (v, s, l) => { const p = mundo.punto(v, s, l); pts.push([p.x, p.z]); };
  for (let s = a.de - 45; s < a.de - 6; s++) mete(via, s, 1); for (let s = 8; s < a.largo - 8; s++) mete(a, s, 0); for (let s = a.a + 8; s < a.a + 45; s++) mete(via, s, 1); if (vuelta) pts.reverse();
  const f = new Fisica(mundo), rumbo = (p) => Math.atan2(-(p[0] - f.x), -(p[1] - f.z)); let k = 0, s = vuelta ? a.a + 44 : a.de - 45, dentro = 0, golpe = 0;
  f.obstaculos = (x, z, r, g) => chocarVia(mundo, x, z, r, g); f.colocar(...pts[0], Math.atan2(-(pts[2][0] - pts[0][0]), -(pts[2][1] - pts[0][1])));
  for (let t = 0; k < pts.length - 6; t += 1 / 60) {
    assert.ok(t < 90, `atascado en ${f.x.toFixed(0)}, ${f.z.toFixed(0)}`); while (k < pts.length - 1 && Math.hypot(pts[k][0] - f.x, pts[k][1] - f.z) < 3.5 + f.velocidad * .35) k++;
    const d = rumbo(pts[k]) - f.rumbo; f.avanzar(1 / 60, { giro: Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 2.6)), gas: f.velocidad < 9 ? .6 : 0, freno: f.velocidad > 10 ? .3 : 0, mano: false, fino: true }); golpe = Math.max(golpe, f.golpe);
    if (mundo.enAtajo(f.x, f.z)) { dentro++; assert.equal(f.firme, 'asfalto'); }
    if (vuelta) continue; // en carrera no se puede desandar la ruta
    const r = situar(mundo, via, s, f.x, f.z); assert.ok(!r.fuera, `da por salido al coche en ${f.x.toFixed(0)}, ${f.z.toFixed(0)}`); assert.ok(Math.abs(r.s - s) < 8, `la carrera salta de ${s.toFixed(0)} a ${r.s.toFixed(0)}`); s = r.s;
  }
  assert.ok(dentro > 15 * 60, 'no ha ido por el atajo'); assert.ok(golpe < .2, `choca: ${golpe.toFixed(2)}`); assert.ok(vuelta || Math.abs(s - a.a - 40) < 12);
});

test('están las texturas de los firmes, y las del móvil pesan mucho menos', () => {
  const peso = (cola) => ['asfalto', 'gastado', 'gravilla'].flatMap(n => [n, n + '-relieve']).reduce((s, n) => s + readFileSync(new URL(`../public/datos/firmes/${n}${cola}.jpg`, import.meta.url)).length, 0);
  assert.ok(peso('') < 3.2e6); assert.ok(peso('-512') < peso('') / 4);
});

test('la hierba sale igual de un tirón que sembrada a trozos', () => {
  const m = zonas[1], p = m.punto(m.rutas[0].via, 3000), grupo = { add() {} }, [una, otra] = [new Hierba(m, grupo), new Hierba(m, grupo)];
  assert.equal(una.actualizar(p, Infinity), 0); let veces = 0; while (otra.actualizar(p, 0)) assert.ok(++veces < 1e5); assert.ok(veces > 100);
  const q = m.punto(m.rutas[0].via, 3100); otra.actualizar(q, 0); while (otra.actualizar(p, 0)); // irse con una tesela a medias y volver no la pierde
  assert.equal(otra.libres.length, 0); assert.equal(otra.act.size, una.act.size); let matas = 0;
  for (const [k, { o }] of una.act) { const b = otra.act.get(k).o; assert.equal(b.count, o.count); matas += o.count; assert.deepEqual(b.position.toArray(), o.position.toArray()); assert.deepEqual(b.instanceMatrix.array.slice(0, o.count * 16), o.instanceMatrix.array.slice(0, o.count * 16)); }
  assert.ok(matas > 1000, `solo ${matas}`);
});

test('el recorte dibuja solo las copias que se ven, y en la sombra solo las que caen en su mapa', () => {
  const g = new THREE.Group(), R = new Rodal(g, [[new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial(), { tinte: true }]], 4), M = new THREE.Matrix4();
  for (const [x, z] of [[0, -20], [0, 20], [500, -20], [0, -400]]) assert.ok(R.poner(M.makeTranslation(x, 0, z), new THREE.Color(1, .5, 0))); assert.ok(!R.poner(M), 'no caben más de las previstas');
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 1000), sol = new THREE.DirectionalLight(); sol.position.set(0, 100, 0); Object.assign(sol.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 200 }); sol.shadow.camera.updateProjectionMatrix();
  const donde = (o) => Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, M); return M.elements[12] + ',' + M.elements[14]; }).join(' '), [vista] = R.vista.mallas, [sombra] = R.oscuro.mallas;
  recortar([R], cam, sol); assert.equal(donde(vista), '0,-20 0,-400'); assert.equal(donde(sombra), '0,-20 0,20'); assert.ok(sombra.castShadow && !vista.castShadow);
  recortar([R], cam, sol, true); assert.equal(vista.count, 4, 'con reflejo se dibujan todas');
  cam.position.y = 900; cam.lookAt(0, 2000, 0); recortar([R], cam, sol); assert.equal(vista.visible, false);
});

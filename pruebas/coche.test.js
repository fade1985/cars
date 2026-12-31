import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('solo quedan los coches de Tripo, y si falla uno sale otro', async () => {
  const { MODELOS, reserva } = await import('../src/modelos.js');
  assert.deepEqual(MODELOS.map(m => m.id), ['fotos', 'civic', 'suzuki', 'antiguo']); for (const m of MODELOS) { assert.ok(existsSync(new URL('../public/datos/' + m.archivo, import.meta.url)), m.archivo); assert.ok(reserva(m) && reserva(m) !== m); }
});

test('el Orion trae todas sus piezas, no pesa de más y mide lo que el de verdad', () => {
  const b = readFileSync(new URL('../public/datos/orion.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), malla = (n) => j.meshes.find((m) => m.name === n).primitives[0];
  for (const n of ['caja', 'carroceria', 'pilotos', 'lejos', 'forro', 'cristales', 'goma', 'tapacubos', 'rueda_dd']) assert.ok(j.nodes.some((o) => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'forro', 'vidrio', 'goma', 'tapacubos']) assert.ok(j.materials.some((o) => o.name === n), `falta el material ${n}`);
  const { min, max } = j.accessors[malla('carroceria').attributes.POSITION], rueda = j.accessors[malla('goma').attributes.POSITION], triangulos = (n) => j.accessors[malla(n).indices].count / 3;
  assert.ok(Math.abs(max[2] - min[2] - 4.229) < .02, 'largo'); for (const k of [1, 2]) assert.ok(Math.abs(rueda.max[k] - .292) < .002 && Math.abs(rueda.min[k] + .292) < .002, 'la rueda, redonda y centrada: si no, baila al girar');
  assert.ok(triangulos('carroceria') + triangulos('pilotos') < 95000 && triangulos('lejos') < 20000 && b.length < 6e6); assert.deepEqual(malla('lejos').attributes, malla('carroceria').attributes, 'la de lejos usa los vértices de la buena: así no lee mal la textura');
});

test('el Orion antiguo trae todas sus piezas', () => {
  const b = readFileSync(new URL('../public/datos/orion-antiguo.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  for (const n of ['caja', 'carroceria', 'lejos', 'rueda_dd']) assert.ok(j.nodes.some((o) => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'faro', 'forro', 'vidrio', 'negro', 'rotulos', 'goma', 'tapacubos']) assert.ok(j.materials.some((o) => o.name === n), `falta el material ${n}`); assert.ok(b.length < 6e6);
});

test('el Suzuki trae todas sus piezas, no pesa de más y mide lo que el Samurai largo', () => {
  const b = readFileSync(new URL('../public/datos/suzuki.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), malla = (n) => j.meshes.find((m) => m.name === n).primitives[0], triangulos = (n) => j.accessors[malla(n).indices].count / 3;
  for (const n of ['caja', 'carroceria', 'pilotos', 'lejos', 'forro', 'cristales', 'goma', 'tapacubos', 'rueda_dd']) assert.ok(j.nodes.some((o) => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'forro', 'vidrio', 'goma', 'tapacubos']) assert.ok(j.materials.some((o) => o.name === n), `falta el material ${n}`);
  const { min, max } = j.accessors[malla('carroceria').attributes.POSITION], rueda = j.accessors[malla('goma').attributes.POSITION];
  assert.ok(Math.abs(max[2] - min[2] - 4.01) < .02, 'largo'); for (const k of [1, 2]) assert.ok(Math.abs(rueda.max[k] - .337) < .006 && Math.abs(rueda.min[k] + .337) < .006, 'la rueda, redonda y centrada: si no, baila al girar');
  assert.ok(triangulos('carroceria') + triangulos('pilotos') < 95000 && triangulos('lejos') < 20000 && b.length < 6e6);
});

test('el rojo de serie del Suzuki no cambia el color de los demás coches', async () => {
  const { elegido, COCHES } = await import('../src/garaje.js'), { MODELOS } = await import('../src/modelos.js'), [orion, civic, suzuki] = MODELOS, c = (id) => COCHES.find(o => o.id === id);
  assert.equal(elegido.color(suzuki).id, 'rojo'); assert.equal(elegido.color(orion).id, 'azul'); elegido.pintar(orion, c('verde')); assert.equal(elegido.color(civic).id, 'verde'); assert.equal(elegido.color(suzuki).id, 'rojo');
  elegido.pintar(suzuki, c('negro')); assert.equal(elegido.color(suzuki).id, 'negro'); assert.equal(elegido.color(orion).id, 'verde');
});

test('three conserva los trozos de sombreador que se cambian en la pintura', async () => {
  const { ShaderLib } = await import('three'); for (const n of ['map_fragment', 'lights_physical_fragment', 'aomap_fragment', 'clearcoat_normal_fragment_begin']) assert.ok(ShaderLib.physical.fragmentShader.includes(`#include <${n}>`), n);
});

test('el Civic trae todas sus piezas, no pesa de más y mide lo que el de verdad', () => {
  const b = readFileSync(new URL('../public/datos/civic.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), pieza = (n) => j.meshes.find((m) => m.name === n).primitives[0], caja = (n) => j.accessors[pieza(n).attributes.POSITION];
  for (const n of ['caja', 'carroceria', 'lejos', 'cristales', 'marcos', 'rueda_dd']) assert.ok(j.nodes.some((o) => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'faro', 'forro', 'vidrio', 'negro', 'rotulos', 'goma', 'tapacubos']) assert.ok(j.materials.some((o) => o.name === n), `falta el material ${n}`);
  const { min, max } = caja('carroceria'), triangulos = j.meshes.filter((m) => m.name !== 'lejos').flatMap((m) => m.primitives).reduce((s, p) => s + j.accessors[p.indices].count / 3, 0);
  assert.ok(Math.abs(max[2] - min[2] - 4.248) < .02, 'largo'); assert.ok(Math.abs(max[1] - 1.46) < .015, 'alto'); assert.ok(triangulos < 85000, `${triangulos} triángulos`); assert.ok(b.length < 6e6);
  const ancho = (z0, z1) => { const v = j.bufferViews[caja('carroceria').bufferView], P = new Float32Array(b.buffer.slice(b.byteOffset + 28 + b.readUInt32LE(12) + v.byteOffset, b.byteOffset + 28 + b.readUInt32LE(12) + v.byteOffset + v.byteLength)); let m = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 2] > z0 && P[i + 2] < z1 && P[i + 1] < .8) m = Math.max(m, Math.abs(P[i])); return 2 * m; };
  assert.ok(Math.abs(ancho(-1.6, -1.1) - ancho(1.1, 1.6)) < .05, 'el morro y la zaga, igual de anchos: la malla de Tripo venía en cuña');
});

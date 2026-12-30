import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('las sombras guardadas del coche son de su forma actual', async () => {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : nada, apply: () => nada, set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => nada, width: 0, height: 0 }) }; globalThis.Path2D = class {}; // para la forma no hacen falta los dibujos
  const { crearCoche } = await import('../src/coche.js'), { MODELOS, leerGhia } = await import('../src/modelos.js'), lee = (n) => Uint8Array.from(readFileSync(new URL('../public/datos/' + n, import.meta.url))).buffer;
  for (const m of MODELOS.filter(m => m.sombras)) {
  const coche = m.archivo ? await leerGhia(lee(m.archivo)) : crearCoche(), datos = lee(m.sombras);
  assert.ok(coche.sombrear(datos), `ha cambiado la forma de ${m.nombre}: ejecuta node tools/sombras.mjs ${m.id}`);
  const s = coche.caja.children.find(o => o.material === coche.mats.pintura).geometry.attributes.sombra.array;
  assert.ok(s.some(v => v < 10) && s.some(v => v > 150), 'tiene que haber chapa al aire y rincones oscuros');
  assert.equal(coche.sombrear(datos.slice(0, -1)), false);
  }
});

test('el coche principal es el de las fotos y los demás son legacy', async () => {
  const { MODELOS, RESERVA } = await import('../src/modelos.js');
  assert.equal(MODELOS[0].id, 'fotos'); assert.deepEqual(MODELOS.filter(m => !m.legacy).map(m => m.id), ['fotos']); assert.equal(RESERVA.archivo, undefined, 'el de reserva no se puede bajar');
});

test('el Orion de las fotos trae todas las piezas que se buscan por nombre', () => {
  const b = readFileSync(new URL('../public/datos/orion-fotos.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  for (const n of ['caja', 'carroceria', 'lejos', 'rueda_dd']) assert.ok(j.nodes.some(o => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'faro', 'vidrio', 'rotulos', 'tapacubos']) assert.ok(j.materials.some(o => o.name === n), `falta el material ${n}`);
});

test('el retoque del Orion de las fotos no toca la forma, y three conserva los trozos de sombreador que se cambian', async () => {
  const lee = (n) => { const b = readFileSync(new URL('../' + n, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); }, a = lee('modelos/orion_tripo.glb'), b = lee('public/datos/orion-fotos.glb');
  const forma = (j) => j.meshes.filter((m) => m.name !== 'lejos').map((m) => [m.name, ...[m.primitives[0].indices, ...Object.values(m.primitives[0].attributes)].map((i) => { const { count, min, max } = j.accessors[i]; return { count, min, max }; })]);
  assert.deepEqual(forma(b), forma(a)); const [buena, lejos] = ['carroceria', 'lejos'].map((n) => b.meshes.find((m) => m.name === n).primitives[0]);
  assert.deepEqual(lejos.attributes, buena.attributes, 'la de lejos usa los vértices de la buena: así no lee mal la textura'); assert.ok(b.accessors[lejos.indices].count < 60000);
  const { ShaderLib } = await import('three'); for (const n of ['map_fragment', 'lights_physical_fragment', 'aomap_fragment']) assert.ok(ShaderLib.physical.fragmentShader.includes(`#include <${n}>`), n);
});

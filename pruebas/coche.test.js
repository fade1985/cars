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

test('el Orion de las fotos trae todas las piezas que se buscan por nombre', () => {
  const b = readFileSync(new URL('../public/datos/orion-fotos.glb', import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  for (const n of ['caja', 'carroceria', 'lejos', 'rueda_dd']) assert.ok(j.nodes.some(o => o.name === n), `falta la pieza ${n}`);
  for (const n of ['chapa', 'piloto', 'faro', 'vidrio', 'rotulos', 'tapacubos']) assert.ok(j.materials.some(o => o.name === n), `falta el material ${n}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { posar, tramosDe, Suelo } from '../src/suelo.js';

const llano = { altura: () => 5, calles: [{ v: {}, arboles: [{ x: 3, z: 4, tam: 1.5, tipo: 'nogal' }, { x: 9, z: 9, tam: 1, tipo: 'zarza' }], cierres: [
  { tipo: 'seca', alto: 1, n: 2, puntos: [{ x: 0, z: 0 }, { x: 3, z: 0 }, { x: 3, z: 4 }] }, { tipo: 'alambre', alto: 1, n: 1, puntos: [{ x: 0, z: 0 }, { x: 3, z: 0 }] }] }] };

test('los tramos de un cierre siguen sus puntos', () => {
  const t = tramosDe(llano, {}, llano.calles[0].cierres[0]); assert.deepEqual(t.map(e => [e.L, e.ya, e.yb]), [[3, 5, 5], [4, 5, 5]]);
});
test('en el mapa del suelo se apoyan los muros macizos y los árboles, no las alambradas ni las zarzas', () => {
  const mat = new THREE.MeshStandardMaterial(), g = new THREE.Group(), arcen = new THREE.Mesh(new THREE.BufferGeometry(), mat); g.add(arcen, new THREE.Mesh());
  const s = new Suelo(llano, g, { mat }, null); assert.equal(s.fijos.length, 3); assert.deepEqual(s.arcenes, [arcen]);
});
test('los parches del pie encuentran su sitio en los materiales de Three', () => {
  for (const k of ['lambert', 'standard']) { const s = { uniforms: {}, vertexShader: THREE.ShaderLib[k].vertexShader, fragmentShader: THREE.ShaderLib[k].fragmentShader }; posar(new THREE.Material()).onBeforeCompile(s); assert.match(s.vertexShader, /vPosa = /); assert.match(s.fragmentShader, /sueloEn\(vPosa\)/); assert.ok(s.uniforms.apoyos && s.uniforms.tonoSuelo && s.uniforms.cuadroSuelo); }
  for (const c of ['common', 'begin_vertex']) assert.ok(THREE.ShaderLib.basic.vertexShader.includes(`#include <${c}>`)); for (const c of ['common', 'map_fragment', 'opaque_fragment']) assert.ok(THREE.ShaderLib.basic.fragmentShader.includes(`#include <${c}>`)); // los que usa el terreno al pintarse en el mapa
});

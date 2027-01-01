import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { azar } from '../src/mundo.js';
import { copa } from '../src/vegetacion.js';
import { crecer, repartir, acercar, detalle, ojo } from '../src/ramas.js';
import { Rodal, recortar } from '../src/recorte.js';
import { PaseSuave, PASOS, SALTO } from '../src/suave.js';

const bolas = Array.from({ length: 15 }, (_, i) => [Math.cos(i * 2.4) * 1.6, 3.2 + i * .25, Math.sin(i * 2.4) * 1.6, 1.1]);

test('el árbol con ramas ocupa lo mismo que el sencillo al que sustituye', () => {
  const sencilla = copa(azar(1), bolas, 17, .5, 'roble'), { copa: hojas, tronco } = crecer(azar(2), bolas, { pie: .2, rama: 2, hoja: [0, 1], colores: ['#5d5145', '#75695a'] });
  const [a, b] = [sencilla, hojas].map(g => { g.computeBoundingBox(); return g.boundingBox; }); for (const l of ['min', 'max']) for (const e of 'xyz') assert.ok(Math.abs(a[l][e] - b[l][e]) < .6, `${l}.${e}: ${a[l][e].toFixed(2)} y ${b[l][e].toFixed(2)}`);
  for (const g of [hojas, tronco]) { for (const k of ['position', 'normal', 'uv', 'color']) assert.ok(g.attributes[k].array.every(Number.isFinite), k); const n = g.attributes.position.count; assert.ok(g.index.array.every(i => i < n)); }
  tronco.computeBoundingBox(); assert.ok(tronco.boundingBox.min.y < -.4 && tronco.boundingBox.max.y < b.max.y, 'el tronco empieza bajo tierra y no asoma por la copa');
  const t = (hojas.index.count + tronco.index.count) / 3; assert.ok(t > 2500 && t < 7000, `${t} triángulos`);
});

test('en un bosque cerrado el nivel con ramas se encoge, y fuera vuelve a su sitio', () => {
  repartir([100, 400]); acercar(0); const lejos = detalle.value.y; repartir(Array.from({ length: 600 }, (_, i) => i * 4)); acercar(1 / 60); assert.ok(detalle.value.y < lejos && detalle.value.y > lejos * .9, 'sin saltos');
  for (let i = 0; i < 600; i++) acercar(1 / 60); assert.ok(detalle.value.y < lejos * .6); assert.ok(detalle.value.x < detalle.value.y); repartir([]); acercar(0); assert.equal(detalle.value.y, lejos);
});

test('cada nivel se dibuja solo a su distancia, y la sombra no cambia', () => {
  const R = new Rodal(new THREE.Group(), [[new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()]], 4, { desde: () => 30, hasta: () => 100 }), M = new THREE.Matrix4(); for (const z of [-10, -40, -90, -200]) R.poner(M.makeTranslation(0, 0, z));
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 1000), sol = new THREE.DirectionalLight(); sol.position.set(0, 400, 0); Object.assign(sol.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, far: 900 }); sol.shadow.camera.updateProjectionMatrix();
  ojo.value.set(0, 0, 0); recortar([R], cam, sol); assert.equal(R.vista.mallas[0].count, 2); assert.equal(R.oscuro.mallas[0].count, 4);
});

test('el suavizado tiembla menos de un píxel, deja la cámara como estaba y empieza de cero en los cortes', () => {
  for (const e of [0, 1]) { assert.ok(PASOS.every(p => Math.abs(p[e]) < .5)); assert.ok(Math.abs(PASOS.reduce((s, p) => s + p[e], 0) / PASOS.length) < .1, 'sin desplazar la imagen'); }
  const cam = new THREE.PerspectiveCamera(60, 1.5, .25, 1000), p = new PaseSuave(cam, false), coche = new THREE.Matrix4(), antes = cam.projectionMatrix.clone(); p.setSize(900, 600);
  const paso = () => { p.preparar(coche); const movida = !cam.projectionMatrix.equals(antes), hay = p.u.hay.value; p.soltar(); assert.ok(cam.projectionMatrix.equals(antes)); return [movida, hay]; };
  assert.deepEqual(paso(), [true, 0]); assert.deepEqual(paso(), [true, 1]); cam.position.x += SALTO * .5; assert.deepEqual(paso(), [true, 1], 'al moverse sigue'); cam.position.x += SALTO * 2; assert.deepEqual(paso(), [true, 0], 'un salto es un corte');
  paso(); cam.rotation.y = 1.5; assert.deepEqual(paso(), [true, 0], 'un giro brusco, también'); paso(); p.setSize(450, 300); assert.deepEqual(paso(), [true, 0], 'y cambiar de tamaño');
});

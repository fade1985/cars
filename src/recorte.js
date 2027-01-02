// Lo que no se ve no se dibuja: árboles, coches y setos uno a uno, y las piezas pequeñas a partir de cierta distancia.
import * as THREE from 'three';
import { sombraLigera } from './ligero.js';
import { ojo } from './ramas.js';

const MARGEN = .4; // metros de más alrededor de cada cosa, por el viento
const luz = { marco: null }; // lo que abarca el mapa de sombras

// Muchas copias de lo mismo. Cada fotograma se apuntan aparte las que se ven y las que dan sombra dentro del mapa, que no son las mismas
export class Rodal {
  // piezas: [geometría, material, { tinte: con color propio cada copia, parte: láminas que bastan para la sombra }]
  // desde y hasta: dan los metros a `ojo` entre los que se ve; la sombra la dan todas
  constructor(grupo, piezas, max, { sombra = true, desde = null, hasta = null } = {}) {
    this.desde = desde; this.hasta = hasta; this.max = max; this.n = 0; this.base = new Float32Array(max * 16); this.tonos = new Float32Array(max * 3); this.bolas = new Float32Array(max * 4);
    const caja = new THREE.Box3(), esfera = new THREE.Sphere(); for (const [g] of piezas) { g.computeBoundingBox(); caja.union(g.boundingBox); } caja.getBoundingSphere(esfera); this.centro = esfera.center; this.radio = esfera.radius; this.q = new THREE.Vector3();
    const datos = (w) => new THREE.InstancedBufferAttribute(new Float32Array(max * w), w).setUsage(THREE.DynamicDrawUsage), malla = (g, m, a, c) => { const o = new THREE.InstancedMesh(g, m, 1); o.instanceMatrix = a; o.instanceColor = c; o.count = 0; o.visible = false; grupo.add(o); return o; };
    this.vista = { m: datos(16), c: piezas.some(([, , o]) => o?.tinte) ? datos(3) : null }; this.vista.mallas = piezas.map(([g, m, o]) => { const v = malla(g, m, this.vista.m, o?.tinte ? this.vista.c : null); v.frustumCulled = false; v.receiveShadow = true; return v; });
    this.oscuro = null; if (!sombra) return;
    this.oscuro = { m: datos(16), c: null }; this.oscuro.mallas = piezas.map(([g, m, o]) => { // solo entran al dibujar las sombras: ahí Three usa su propio material y de este mira el recorte de las hojas
      const s = malla(g, new THREE.MeshBasicMaterial({ map: m.alphaTest ? m.map : null, alphaTest: m.alphaTest, side: m.side }), this.oscuro.m, null); s.castShadow = true; s.intersectsFrustum = (f) => f === luz.marco; if (o?.parte) sombraLigera(s, o.parte); return s; });
  }
  limpiar() { this.n = 0; }
  poner(M, color) { // devuelve si cabía
    if (this.n >= this.max) return false; const i = this.n++, e = M.elements, { q } = this; this.base.set(e, i * 16); if (color) color.toArray(this.tonos, i * 3); else this.tonos.fill(1, i * 3, i * 3 + 3);
    q.copy(this.centro).applyMatrix4(M).toArray(this.bolas, i * 4); this.bolas[i * 4 + 3] = this.radio * M.getMaxScaleOnAxis() + MARGEN; return true;
  }
  #apunta({ m, c, mallas }, P, de = 0, a2 = Infinity) { // P: los cuatro planos laterales; sin ellos entran todas
    const { base, tonos, bolas } = this, a = m.array, t = c?.array; let k = 0;
    for (let i = 0; i < this.n; i++) {
      if (de || a2 < Infinity) { const x = base[i * 16 + 12] - ojo.value.x, z = base[i * 16 + 14] - ojo.value.z, d = x * x + z * z; if (d < de * de || d > a2) continue; }
      if (P) { const x = bolas[i * 4], y = bolas[i * 4 + 1], z = bolas[i * 4 + 2], r = -bolas[i * 4 + 3]; let j = 0; while (j < 16 && P[j] * x + P[j + 1] * y + P[j + 2] * z + P[j + 3] >= r) j += 4; if (j < 16) continue; }
      for (let j = 0, d = i * 16, h = k * 16; j < 16; j++) a[h + j] = base[d + j];
      if (t) for (let j = 0; j < 3; j++) t[k * 3 + j] = tonos[i * 3 + j]; k++;
    }
    for (const o of mallas) { o.count = k; o.visible = k > 0; }
    if (k) for (const b of [m, c]) if (b) { b.clearUpdateRanges(); b.addUpdateRange(0, k * b.itemSize); b.needsUpdate = true; }
  }
  recortar(vista, sombra) { this.#apunta(this.vista, vista, this.desde?.(), this.hasta ? this.hasta() ** 2 : undefined); if (this.oscuro && sombra) this.#apunta(this.oscuro, sombra); }
}

const M = new THREE.Matrix4(), marco = new THREE.Frustum(), lados = [new Float32Array(16), new Float32Array(16)];
const planos = (f, a) => { for (let i = 0; i < 4; i++) { const { normal: n, constant } = f.planes[i]; a[i * 4] = n.x; a[i * 4 + 1] = n.y; a[i * 4 + 2] = n.z; a[i * 4 + 3] = constant; } return a; };
// Con la cámara y el sol ya en su sitio. `todo`: sin recortar la vista, para cuando además hay un reflejo. `sombra`: si se va a rehacer la del sol (guardada.js); si no, lo que la da se queda como estaba
export function recortar(rodales, cam, sol, todo = false, sombra = true) {
  cam.updateMatrixWorld(); sol.updateMatrixWorld(); sol.target.updateMatrixWorld(); sol.shadow.updateMatrices(sol); luz.marco = sol.shadow.getFrustum();
  const v = todo ? null : planos(marco.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), lados[0]), s = sombra ? planos(luz.marco, lados[1]) : null; for (const r of rodales) r.recortar(v, s);
}

// Lo pequeño deja de dibujarse a los metros que diga `userData.hasta` o, si no lo dice y es una pieza suelta, cuando ocupa unos tres píxeles
export class Lejania {
  constructor(grupo) {
    this.l = []; this.ult = new THREE.Vector3(1e9, 0, 0); grupo.updateMatrixWorld(true);
    grupo.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld), hasta = o.userData.hasta ?? (b.radius < 6 ? Math.max(120, b.radius * 600) : 0); if (hasta) this.l.push({ o, c: b.center, d: hasta + b.radius }); });
  }
  actualizar(p, todo = false) {
    if (todo) { if (this.ult.x < 1e9) { this.ult.x = 1e9; for (const { o } of this.l) o.visible = true; } return; }
    if (this.ult.distanceToSquared(p) < 100) return; this.ult.copy(p); for (const { o, c, d } of this.l) o.visible = c.distanceToSquared(p) < d * d;
  }
}

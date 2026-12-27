// Robledal, matorral y bolos de granito. Los árboles lejanos son láminas pintadas a partir del árbol 3D.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { azar } from './mundo.js';

// Matas de hierba alrededor de la cámara, en teselas que se reciclan
export class Hierba {
  constructor(mundo, grupo) {
    this.m = mundo; this.L = 14; this.R = 3; this.libres = []; this.act = new Map();
    const p = [], n = [], c = [], r = azar(8);
    for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = r() * .42, x = Math.cos(a) * d, z = Math.sin(a) * d, g = r() * 3.14, w = .018 + r() * .014, h = .16 + r() * .3, ix = (r() - .5) * .22, iz = (r() - .5) * .22; p.push(x - Math.cos(g) * w, -.05, z - Math.sin(g) * w, x + Math.cos(g) * w, -.05, z + Math.sin(g) * w, x + ix, h, z + iz); for (let k = 0; k < 3; k++) { n.push(ix, 1, iz); c.push(...(k < 2 ? [.42, .42, .4] : [1.2, 1.15, 1])); } }
    const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    for (let i = 0; i < (2 * this.R + 1) ** 2; i++) { const o = new THREE.InstancedMesh(g, mat, 420); o.count = 0; o.receiveShadow = true; o.setColorAt(0, new THREE.Color()); o.boundingSphere = new THREE.Sphere(); grupo.add(o); this.libres.push(o); }
  }
  actualizar(cam, cupo = 2) {
    const { L, R, m } = this, ci = Math.floor(cam.x / L), cj = Math.floor(cam.z / L); let faltan = 0;
    for (const [k, t] of this.act) if (Math.abs(t.i - ci) > R || Math.abs(t.j - cj) > R) { t.o.count = 0; this.libres.push(t.o); this.act.delete(k); }
    const M = new THREE.Matrix4(), c = new THREE.Color();
    for (let d = 0; d <= R; d++) for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== d) continue; const i = ci + a, j = cj + b, k = i * 10000 + j; if (this.act.has(k)) continue; if (cupo-- <= 0) { faltan++; continue; }
      const o = this.libres.pop(), r = azar(i * 5171 + j * 91193), x0 = i * L, z0 = j * L; let n = 0, y0 = m.altura(x0 + L / 2, z0 + L / 2);
      for (let q = 0; q < 420; q++) {
        const x = r() * L, z = r() * L, g = r() * 6.283, s = .6 + r() * .9, t = r(), X = x0 + x, Z = z0 + z, rc = m.mascara(m.roca, X, Z), bo = m.mascara(m.bosque, X, Z);
        if (t < rc * .7 + bo * .55) continue; let e = 99; for (const p of m.cerca(X, Z, 12)) e = Math.min(e, p.d); if (e < 4.3 + t * .9) continue; const y = m.altura(X, Z); if (y < m.nivel + .5) continue;
        const cs = Math.cos(g) * s, sn = Math.sin(g) * s; M.set(cs, 0, sn, x, 0, s * (e < 7 ? .6 : 1), 0, y - y0 - .04, -sn, 0, cs, z, 0, 0, 0, 1); o.setMatrixAt(n, M); o.setColorAt(n++, c.setRGB(.19 + t * .16, .21 + t * .10, .06 + t * .03));
      }
      o.count = n; o.position.set(x0, y0, z0); o.boundingSphere.center.set(L / 2, 0, L / 2); o.boundingSphere.radius = L * 1.2; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; this.act.set(k, { i, j, o });
    }
    return faltan;
  }
}
const LADO = 200, RADIO = 1300, CERCA = 130;

function copa(r, bolas, porBola, tam) { // hojas repartidas en racimos, con normales esféricas para que la luz sea suave
  const p = [], n = [], u = [], idx = [], a = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (const [bx, by, bz, br] of bolas) for (let k = 0; k < porBola; k++) {
    const th = r() * 6.283, ph = Math.acos(1 - 1.75 * r()), d = br * (.72 + .3 * r());
    a.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn.copy(a).add(v.set(r() - .5, r() - .5, r() - .5).multiplyScalar(1.3)).normalize());
    const s = tam * (.75 + .5 * r()), b = p.length / 3, giro = r() * 6.283;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set((i * Math.cos(giro) - j * Math.sin(giro)) * s, (i * Math.sin(giro) + j * Math.cos(giro)) * s, 0).applyQuaternion(q);
      p.push(bx + a.x * d + v.x, by + a.y * d * .82 + v.y, bz + a.z * d + v.z);
      nn.set(bx + a.x * d + v.x * .6, (by + a.y * d - bolas[0][1]) + v.y * .6 + .5, bz + a.z * d + v.z * .6).normalize(); n.push(nn.x, nn.y, nn.z);
      u.push((i + 1) / 2, (j + 1) / 2);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); return g;
}
function tronco() {
  const l = [], t = (x, y, z, h, r1, r2, rx, rz) => { const g = new THREE.CylinderGeometry(r2, r1, h, 7, 1, true); g.translate(0, h / 2, 0); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); l.push(g); };
  t(0, -.5, 0, 4.2, .23, .15, .03, .04); t(0, 2.7, 0, 2.6, .12, .05, .5, .3); t(0, 2.5, 0, 2.6, .12, .05, -.45, -.55); t(0, 3.1, 0, 2.6, .11, .05, .1, .6);
  return mergeGeometries(l);
}

export class Vegetacion {
  constructor(mundo, grupo, renderer, hojas, calidad = 1) {
    this.m = mundo; this.g = grupo; this.teselas = new Map(); this.ult = new THREE.Vector3(1e9, 0, 0); this.calidad = calidad;
    this.radio = RADIO * (calidad < 1 ? .6 : 1);
    const r = azar(77);
    const gCopa = copa(r, [[0, 5.2, 0, 2.1], [1.4, 4.5, .6, 1.4], [-1.3, 4.7, -.5, 1.5], [.2, 4.3, -1.5, 1.3], [-.3, 4.2, 1.5, 1.35], [.2, 6.5, .1, 1.35]], 17, .95), gTronco = tronco();
    const viento = (m, k) => { m.onBeforeCompile = (s) => { s.uniforms.t = this.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n float fa = instanceMatrix[3].x*.35 + instanceMatrix[3].z*.21; transformed.xz += vec2(sin(t*1.3+fa+position.y), cos(t*1.1+fa))*${k}*max(position.y-1.,0.);\n#endif`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; };
    this.t = { value: 0 };
    const mHoja = viento(new THREE.MeshLambertMaterial({ map: hojas, alphaTest: .42, side: THREE.DoubleSide, color: 0xa39c72 }), '.012');
    const mTronco = new THREE.MeshLambertMaterial({ color: 0x6d6154 });
    const max = 1600, inst = (g, m, sombra) => { const o = new THREE.InstancedMesh(g, m, max); o.count = 0; o.frustumCulled = false; o.castShadow = sombra; o.receiveShadow = true; o.setColorAt(0, new THREE.Color(1, 1, 1)); grupo.add(o); return o; };
    this.copas = inst(gCopa, mHoja, true); this.troncos = inst(gTronco, mTronco, true);
    const gMata = copa(azar(5), [[0, .25, 0, .75], [.6, .15, .3, .5], [-.5, .15, -.3, .5]], 9, .5); this.matas = inst(gMata, viento(new THREE.MeshLambertMaterial({ map: hojas, alphaTest: .42, side: THREE.DoubleSide, color: 0xb0a060 }), '.03'), false);
    const gRoca = new THREE.IcosahedronGeometry(1, 2), pr = gRoca.attributes.position, sem = (x, y, z) => Math.sin(x * 2.3 + y * 1.7) * .13 + Math.sin(z * 3.1 - x * 1.9) * .1 + Math.sin(y * 4.3 + z * 2.2) * .06;
    for (let i = 0; i < pr.count; i++) { const x = pr.getX(i), y = pr.getY(i), z = pr.getZ(i), k = 1 + sem(x, y, z); pr.setXYZ(i, x * k, y * k * .72, z * k); } gRoca.computeVertexNormals();
    this.rocas = inst(gRoca, new THREE.MeshStandardMaterial({ color: 0x9b9184, roughness: 1, envMapIntensity: .4 }), true);
    this.#lamina(renderer, gCopa, gTronco, mHoja, mTronco);
  }
  #lamina(renderer, gc, gt, mh, mt) {
    const e = new THREE.Scene(), cam = new THREE.OrthographicCamera(-4.2, 4.2, 8.4, 0, .1, 40); cam.position.set(0, 0, 20);
    const bh = new THREE.MeshLambertMaterial({ map: mh.map, alphaTest: .42, side: THREE.DoubleSide, color: 0xa39c72 });
    bh.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    e.add(new THREE.Mesh(gc, bh), new THREE.Mesh(gt, mt)); e.add(new THREE.HemisphereLight(0xffffff, 0x555544, 2.6)); const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(.2, 1, .5); e.add(d);
    const rt = new THREE.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType });
    const tm = renderer.toneMapping, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x3c4a20, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(e, cam); renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.setClearColor(cc, ca);
    const una = new THREE.PlaneGeometry(8.4, 8.4); una.translate(0, 4.2, 0); const dos = una.clone().rotateY(Math.PI / 2); this.gLam = mergeGeometries([una, dos]);
    const nn = this.gLam.attributes.normal, pp = this.gLam.attributes.position; for (let i = 0; i < nn.count; i++) { const v = new THREE.Vector3(pp.getX(i) * .35, 1.6, pp.getZ(i) * .35).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
    this.mLam = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: .3, side: THREE.DoubleSide });
    this.mLam.onBeforeCompile = (s) => {
      s.uniforms.ojo = this.ojo = { value: this.ult.clone() };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 ojo;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n if (distance((modelMatrix*instanceMatrix[3]).xz, ojo.xz) < ${CERCA.toFixed(1)}) transformed = vec3(0.);\n#endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
  }
  #tesela(i, j) {
    const m = this.m, x0 = i * LADO, z0 = j * LADO, r = azar(i * 7919 + j * 104729), arb = [], mat = [], roc = [];
    const libre = (x, z, d) => { for (const p of m.cerca(x, z, 30)) if (p.d < d) return false; for (const c of m.casasCerca(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.a / 2 + 3) return false; return true; };
    const caben = 1150 * (this.calidad < 1 ? .6 : 1);
    for (let k = 0; k < caben; k++) {
      const x = x0 + r() * LADO, z = z0 + r() * LADO, q = r(), e = r(), gi = r(), to = r(); if (Math.abs(x) > m.medio - 30 || Math.abs(z) > m.medio - 30) continue;
      const b = m.mascara(m.bosque, x, z), rc = m.mascara(m.roca, x, z);
      if (q < (b - .15) * 1.25) { if (libre(x, z, 5.6)) { const y = m.altura(x, z); if (y > m.nivel + .5) arb.push(x, y, z, .62 + e * .75, gi * 6.283, to); } }
      else if (e < .28 && b < .5) { const tam = .5 + to * 1.1 * (to > .8 ? 1.7 : 1); if (libre(x, z, 4.6 + tam * 1.3)) { const y = m.altura(x, z); if (y > m.nivel + .3) (gi < rc * .55 + .04 ? roc : mat).push(x, y, z, tam, gi * 40, to); } }
    }
    const o = { i, j, arb, mat, roc, malla: null }, n = arb.length / 6;
    if (n) {
      const l = new THREE.InstancedMesh(this.gLam, this.mLam, n), M = new THREE.Matrix4(), c = new THREE.Color();
      for (let k = 0; k < n; k++) { matriz(M, arb, k); M.elements[12] -= x0; M.elements[14] -= z0; l.setMatrixAt(k, M); l.setColorAt(k, tinte(c, arb[k * 6 + 5])); }
      l.position.set(x0, 0, z0); l.computeBoundingSphere(); this.g.add(l); o.malla = l;
    }
    return o;
  }
  actualizar(cam, dt, cupo = 1) {
    this.t.value += dt; if (this.ojo) this.ojo.value.copy(this.ult);
    const ci = Math.floor(cam.x / LADO), cj = Math.floor(cam.z / LADO), R = Math.ceil(this.radio / LADO); let faltan = [];
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const d = Math.hypot(a, b); if (d * LADO > this.radio) continue; const k = (ci + a) * 1000 + cj + b; if (!this.teselas.has(k)) faltan.push([d, k, ci + a, cj + b]); }
    faltan.sort((a, b) => a[0] - b[0]);
    for (const [, k, i, j] of faltan.slice(0, cupo)) { this.teselas.set(k, this.#tesela(i, j)); if (Math.hypot(i - ci, j - cj) < 2) this.ult.x = 1e9; }
    if (Math.hypot(cam.x - this.ult.x, cam.z - this.ult.z) > 12) {
      for (const [k, t] of this.teselas) if (Math.hypot(t.i - ci, t.j - cj) * LADO > this.radio + 2 * LADO) { if (t.malla) { this.g.remove(t.malla); t.malla.dispose(); } this.teselas.delete(k); }
      this.#cerca(cam, ci, cj);
    }
    return faltan.length;
  }
  #cerca(cam, ci, cj) {
    this.ult.copy(cam); if (this.ojo) this.ojo.value.copy(cam);
    const M = new THREE.Matrix4(), c = new THREE.Color(); let na = 0, nm = 0, nr = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const t = this.teselas.get((ci + a) * 1000 + cj + b); if (!t) continue;
      const cada = (l, d, f) => { for (let k = 0; k < l.length / 6; k++) if ((l[k * 6] - cam.x) ** 2 + (l[k * 6 + 2] - cam.z) ** 2 < d * d) f(k); };
      cada(t.arb, CERCA, (k) => { if (na >= 1600) return; matriz(M, t.arb, k); this.copas.setMatrixAt(na, M); this.troncos.setMatrixAt(na, M); this.copas.setColorAt(na++, tinte(c, t.arb[k * 6 + 5])); });
      cada(t.mat, 110, (k) => { if (nm >= 1600) return; matriz(M, t.mat, k); this.matas.setMatrixAt(nm, M); this.matas.setColorAt(nm++, tinte(c, t.mat[k * 6 + 5])); });
      cada(t.roc, 190, (k) => { if (nr >= 1600) return; matriz(M, t.roc, k); this.rocas.setMatrixAt(nr++, M); });
    }
    for (const [o, n] of [[this.copas, na], [this.troncos, na], [this.matas, nm], [this.rocas, nr]]) { o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
  // Troncos y rocas grandes con los que se puede chocar
  chocar(x, z, r, golpe) {
    const t = this.teselas.get(Math.floor(x / LADO) * 1000 + Math.floor(z / LADO)); if (!t) return;
    for (const [l, k, min] of [[t.arb, .26, 0], [t.roc, .85, .8]]) for (let i = 0; i < l.length; i += 6) {
      const dx = x - l[i], dz = z - l[i + 2]; if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || l[i + 3] < min) continue;
      const d = Math.hypot(dx, dz) || .01, s = r + k * l[i + 3]; if (d < s) golpe(dx / d, dz / d, s - d);
    }
  }
}
function matriz(M, l, k) { const i = k * 6, s = l[i + 3], c = Math.cos(l[i + 4]) * s, d = Math.sin(l[i + 4]) * s; M.set(c, 0, d, l[i], 0, s * (.9 + l[i + 5] * .25), 0, l[i + 1], -d, 0, c, l[i + 2], 0, 0, 0, 1); }
function tinte(c, t) { return c.setRGB(.72 + t * .5, .80 + ((t * 7.3) % 1) * .32, .62 + ((t * 3.7) % 1) * .4); }

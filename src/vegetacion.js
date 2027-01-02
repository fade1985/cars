// Robledal, matorral y bolos de granito. Los árboles lejanos son láminas pintadas a partir del árbol 3D.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { azar } from './mundo.js';
import { perforable } from './maqueta.js';
import { enCalle, enClaro } from './asentar.js';
import { medir } from './medidos.js';
import { margenEn } from './margenes.js';
import { deCorteza, matas, ramos } from './firmes.js';
import { nevable } from './nieve.js';
import { barajar } from './ligero.js';
import { Rodal } from './recorte.js';
import { posar, SUELO_PARS, usarSuelo } from './suelo.js';
import { crecer, fundir, ojo, detalle, alcance, repartir, acercar } from './ramas.js';

// Hierba de láminas: tres cruzadas por mata, con cuatro dibujos. El viento pasa a rachas y el coche aparta y peina la que tiene cerca
export const aire = { t: { value: 0 }, coche: { value: new THREE.Vector3(1e6, 0, 0) }, rumbo: { value: new THREE.Vector2(0, 1) } }; // coche: x, z y velocidad
// Hacia dónde empuja el aire en un pie de planta: el viento, a rachas que cruzan el campo, y el coche, que aparta lo que tiene cerca y arrastra aire detrás. x y z, y en y cuánto aplasta
const AIRE = /* glsl */`uniform float aireT; uniform vec3 aireCoche; uniform vec2 aireRumbo;
      vec3 aireEn(vec3 pie, float fa) {
        vec2 va = vec2(.82, .57); float racha = .5 + .5 * sin(dot(pie.xz, va) * .30 - aireT * 1.5 + sin(pie.z * .11 + aireT * .2) * 1.6); racha *= racha;
        vec2 w = va * (.045 + .22 * racha) + vec2(sin(aireT * 4.3 + pie.x * 2.9 + fa), cos(aireT * 3.7 + pie.z * 3.1)) * (.02 + .033 * racha);
        vec2 d = pie.xz - aireCoche.xy; float largo = dot(d, aireRumbo), cola = -largo; vec2 lado = d - aireRumbo * largo; float ancho = length(lado), vel = clamp(abs(aireCoche.z) / 25., 0., 1.);
        float junto = smoothstep(2.1, .8, ancho) * smoothstep(3., 2., abs(largo)), tras = smoothstep(4.5, 1., ancho) * smoothstep(-2., 2., cola) * exp(-max(cola, 0.) * .11) * vel;
        w += lado / max(ancho, .1) * (junto * 1.1 + tras * .45) + aireRumbo * tras * (.35 + .35 * sin(aireT * 17. + pie.x * 2.3 + pie.z * 1.7));
        return vec3(w.x, junto, w.y);
      }`, conAire = (s) => { s.uniforms.aireT = aire.t; s.uniforms.aireCoche = aire.coche; s.uniforms.aireRumbo = aire.rumbo; };
function mata(hasta) { // hasta: metros a los que se acaba la hierba sembrada; antes se va quedando en nada
  const p = [], n = [], u = [], idx = [], r = azar(21), ANCHO = .5, ALTO = .6, PISOS = [0, .45, 1];
  for (let k = 0; k < 3; k++) { const a = k * 1.047 + (r() - .5) * .3, c = Math.cos(a), s = Math.sin(a), ox = (r() - .5) * .22, oz = (r() - .5) * .22, b = p.length / 3, al = ALTO * (.85 + r() * .25);
    for (const t of PISOS) for (const q of [-1, 1]) { p.push(ox + c * q * ANCHO, t * al - .05, oz + s * q * ANCHO); n.push(c * q * .3, 1, s * q * .3); u.push((q * (k & 1 ? -1 : 1) + 1) / 2, t); }
    for (let i = 0; i < 2; i++) { const q = b + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); for (const [k, l, w] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, w)); g.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({ map: matas.value, alphaTest: .36, side: THREE.DoubleSide, color: new THREE.Color().setRGB(1.42, 1.48, 1.55) });
  mat.onBeforeCompile = (s) => {
    conAire(s); s.uniforms.aireOjo = ojo; s.fragmentShader = '#define SOMBRA_HOJA\n' + s.fragmentShader;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform vec3 aireOjo; ${AIRE}`).replace('#include <uv_vertex>', `#include <uv_vertex>
      vec3 pie = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; float sy = length(instanceMatrix[1].xyz), sx = length(instanceMatrix[0].xyz);
      { float h = fract(sin(dot(floor(instanceMatrix[3].xz * 64.), vec2(12.9898, 78.233))) * 43758.5453), cual = sy < sx * .7 ? floor(h * 2.) : h < .34 ? 0. : h < .62 ? 1. : h < .84 ? 2. : 3.; vMapUv = vec2((clamp(uv.x, .004, .996) + cual) * .25, uv.y * .985 + .01); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float lejos = distance(pie.xz, aireOjo.xz), k = uv.y * uv.y, alto = max(position.y, 0.) * sy; transformed.y *= 1. - smoothstep(${(hasta * .8).toFixed(1)}, ${hasta.toFixed(1)}, lejos);
        vec3 w = aireEn(pie, uv.x * 2.); w.xz *= 1. / (1. + length(w.xz) * .5); vec3 q = vec3(w.x, -.45 * dot(w.xz, w.xz) - .35 * w.y, w.z) * k * alto;
        transformed += vec3(dot(instanceMatrix[0].xyz, q) / (sx * sx), dot(instanceMatrix[1].xyz, q) / (sy * sy), dot(instanceMatrix[2].xyz, q) / (sx * sx)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 tx = vMapUv * vec2(2048., 512.); vec2 a = dFdx(tx), b = dFdy(tx); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(a, a), dot(b, b)))) * .42; }`) // de lejos las briznas no se deshacen
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * pow(max(dot(-geometryViewDir, directionalLights[0].direction), 0.), 5.) * .22; // a contraluz se enciende
      #endif`);
  };
  mat.customProgramCacheKey = () => 'mata' + hasta; return [g, mat];
}

// Matas de hierba alrededor de la cámara, en teselas que se reciclan
export class Hierba {
  constructor(mundo, grupo, calidad = 1) {
    this.m = mundo; this.L = 14; this.R = calidad < 1 ? 2 : 3; this.matas = Math.round(620 * calidad); this.extra = mundo.margen ? Math.round(900 * calidad) : 0; // las de más, solo para la hierba alta del borde de la carretera
    this.libres = []; this.act = new Map(); this.obra = null; // obra: la tesela a medio sembrar
    const [g, mat] = mata(this.R * this.L);
    for (let i = 0; i < (2 * this.R + 1) ** 2; i++) { const o = new THREE.InstancedMesh(g, mat, this.matas + this.extra); o.count = 0; o.receiveShadow = true; o.setColorAt(0, new THREE.Color()); o.boundingSphere = new THREE.Sphere(); grupo.add(o); this.libres.push(o); }
  }
  // Siembra durante `ms` como mucho y sigue en el fotograma siguiente. Devuelve las teselas que faltan
  actualizar(cam, ms = 2) {
    const { L, R, m } = this, ci = Math.floor(cam.x / L), cj = Math.floor(cam.z / L), fin = performance.now() + ms, lejos = (t) => Math.abs(t.i - ci) > R || Math.abs(t.j - cj) > R; let faltan = 0;
    for (const [k, t] of this.act) if (lejos(t)) { t.o.count = 0; this.libres.push(t.o); this.act.delete(k); }
    if (this.obra && lejos(this.obra)) { this.libres.push(this.obra.o); this.obra = null; }
    let avanza = !!this.obra; if (avanza && !this.#sembrar(fin)) faltan++; // avanza: ya se ha avanzado algo y toca mirar el reloj
    for (let d = 0; d <= R; d++) for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== d) continue; const i = ci + a, j = cj + b, k = i * 10000 + j; if (this.act.has(k) || this.obra?.k === k) continue;
      if (this.obra || (avanza && performance.now() >= fin)) { faltan++; continue; } avanza = true;
      const x0 = i * L, z0 = j * L; this.obra = { i, j, k, x0, z0, o: this.libres.pop(), r: azar(i * 5171 + j * 91193), extra: this.extra && m.cerca(x0 + L / 2, z0 + L / 2, 20).some(p => p.v.ref === m.margen.ref) ? this.extra : 0, q: 0, n: 0, y0: m.altura(x0 + L / 2, z0 + L / 2) }; if (!this.#sembrar(fin)) faltan++;
    }
    return faltan;
  }
  #sembrar(fin) { // sigue con la tesela en obra; devuelve si la ha terminado
    const { L, m, obra: t } = this, { o, r, x0, z0, y0 } = t, M = new THREE.Matrix4(), c = new THREE.Color();
    for (let hechas = 0; t.q < this.matas + t.extra; t.q++) {
      if (++hechas % 16 === 0 && performance.now() >= fin) return false; // aún no se ha contado ni sorteado esta mata: al volver se sigue por ella
      const sobra = t.q >= this.matas;
      const x = r() * L, z = r() * L, g = r() * 6.283, s = .6 + r() * .9, h = r(), X = x0 + x, Z = z0 + z, rc = m.mascara(m.roca, X, Z), bo = m.mascara(m.bosque, X, Z);
      if (!sobra && !m.margen && h < rc * .7 + bo * .55) continue; let e = 99, c0 = null; for (const p of m.cerca(X, Z, 12)) if (p.d - p.m < e) { e = p.d - p.m; c0 = p; }
      const o0 = c0 && e < 9 ? margenEn(m, c0.v, c0.s, c0.lat) : null, corro = .5 + .5 * Math.sin(X * .31 + Math.sin(Z * .23) * 2.1) * Math.sin(Z * .27 + X * .11), alta = o0 ? o0.alta * (.55 + .45 * corro) * Math.min(1, (e - .7) / 1.1) * Math.min(1, (9 - e) / 3.5) : 0; // hierba alta: crece desde el borde de la piedra y se pierde en el prado
      if (sobra ? alta < .12 || h > alta + .25 : o0 ? !o0.alta || e < .8 + h * .5 : e < .9 + h * .9 || h < rc * .7 + bo * .55) continue; if (enCalle(m, X, Z) === 2) continue; const y = m.altura(X, Z); if (y < m.nivelEn(X, Z) + .5) continue;
      const cs = Math.cos(g) * s, sn = Math.sin(g) * s; M.set(cs, 0, sn, x, 0, s * (e < 3.6 ? .6 : 1), 0, y - y0 - .04, -sn, 0, cs, z, 0, 0, 0, 1); if (alta > 0) { const w = 1 + alta * .25; for (const i of [0, 2, 8, 10]) M.elements[i] *= w; M.elements[5] = s * (.62 + alta * (.28 + .62 * corro)); }
      c.setRGB(.27 + h * .20, .26 + h * .13, .11 + h * .07); if (o0) c.lerp(PASTO.setRGB(.40 + g * .026, .305 + g * .023, .185 + g * .017), o0.seca * Math.min(1, alta * 1.6 + .25));
      o.setMatrixAt(t.n, M); o.setColorAt(t.n++, c);
    }
    o.count = t.n; o.position.set(x0, y0, z0); o.boundingSphere.center.set(L / 2, 0, L / 2); o.boundingSphere.radius = L * 1.2; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; this.act.set(t.k, t); this.obra = null; return true;
  }
}
const SIEMBRA = 1.5; // ms por fotograma
const PASTO = new THREE.Color(), LADO = 200, RADIO = 1300, CERCA = 150, TOPE = 2000;
export const CELDA_HOJA = { roble: [0, 1], pino: [1, 1], mata: [0, 0], helecho: [1, 0] }; // en el follaje de firmes.js

// Copa: láminas de hojas repartidas en racimos. Las normales son redondeadas y el interior va más oscuro.
export function copa(r, bolas, densidad, tam, celda, { aplasta = .82, sombra = .42 } = {}) {
  const p = [], n = [], u = [], c = [], idx = [], a = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), nn = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), [cu, cv] = CELDA_HOJA[celda];
  let y0 = 1e9, y1 = -1e9, mx = 0, mz = 0; for (const [x, y, z, R] of bolas) { y0 = Math.min(y0, y - R * aplasta); y1 = Math.max(y1, y + R * aplasta); mx += x / bolas.length; mz += z / bolas.length; }
  const my = y0 + (y1 - y0) * .35, ancho = Math.max(...bolas.map(([x, , z, R]) => Math.hypot(x - mx, z - mz) + R));
  for (const [bx, by, bz, br] of bolas) for (let k = 0, m = Math.max(3, Math.round(densidad * br * br)); k < m; k++) {
    const th = r() * 6.283, ph = Math.acos(1 - 1.8 * r()), d = br * (.55 + .45 * Math.sqrt(r()));
    a.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    q.setFromUnitVectors(Z, nn.copy(a).add(v.set(r() - .5, r() - .35, r() - .5).multiplyScalar(1.5)).normalize());
    const s = tam * (.7 + .6 * r()), b = p.length / 3, giro = r() * 6.283, X = bx + a.x * d, Y = by + a.y * d * aplasta, W = bz + a.z * d;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set((i * Math.cos(giro) - j * Math.sin(giro)) * s, (i * Math.sin(giro) + j * Math.cos(giro)) * s, 0).applyQuaternion(q);
      const x = X + v.x, y = Y + v.y, z = W + v.z; p.push(x, y, z);
      nn.set((x - bx) / br * .75 + (x - mx) / ancho * .6, (y - by) / br * .75 + (y - my) / (y1 - y0) * .9 + .25, (z - bz) / br * .75 + (z - mz) / ancho * .6).normalize(); n.push(nn.x, nn.y, nn.z);
      const fuera = Math.min(1, Math.hypot((x - mx) / ancho, (y - my) / (y1 - my))), alto = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), o = sombra + (1 - sombra) * Math.min(1, .25 + fuera * .45 + alto * .5) * (.62 + .38 * Math.min(1, d / br + a.y * .35));
      c.push(o, o, o); u.push((cu + (i + 1) / 2) / 2, (cv + (j + 1) / 2) / 2);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return Object.assign(geometria(p, n, u, c, idx), { bolas }); // los racimos, para que crecer() haga el mismo árbol con ramas
}
function geometria(p, n, u, c, idx) { const g = new THREE.BufferGeometry(); for (const [k, l, w] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, w)); g.setIndex(idx); return g; }

function helecho(r) { // roseta de frondas arqueadas
  const p = [], n = [], u = [], c = [], idx = [], [cu, cv] = CELDA_HOJA.helecho;
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * 6.283 + r() * .5, L = .75 + r() * .4, w = .2 + r() * .06, X = Math.cos(a), Z = Math.sin(a), sube = .75 + r() * .5;
    for (let i = 0; i <= 4; i++) { const t = i / 4, d = L * t, y = sube * L * (t - .72 * t * t), b = p.length / 3;
      for (const l of [-1, 1]) { p.push(X * d - Z * l * w, y, Z * d + X * l * w); n.push(X * .35, 1, Z * .35); u.push((cu + (l + 1) / 2) / 2, (cv + t) / 2); const o = .45 + .55 * t; c.push(o, o, o); }
      if (i < 4) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  return geometria(p, n, u, c, idx);
}
// Escoba: ramos de varas finas (tools/escobas.py) que salen de varios pies y se abren, los de fuera más tumbados
function escoba(r, ramas) {
  const p = [], n = [], u = [], c = [], idx = [], PISOS = [0, .5, 1];
  for (let k = 0; k < ramas; k++) {
    const q = (k + .5) / ramas, a = k * 2.4 + r() * .6, abre = .03 + q * .56, L = (1.06 - q * .26) * (.78 + r() * .34), w = L * (.40 + r() * .08), X = Math.cos(a), Z = Math.sin(a), g = a + 1.571 + (r() - .5) * 2.1, gx = Math.cos(g) * w, gz = Math.sin(g) * w, d0 = .04 + q * .16, b = p.length / 3, cual = r() < .55 ? 0 : 1, vuelta = r() < .5 ? 1 : -1;
    for (const t of PISOS) { const s = Math.sin(abre * (.75 + .5 * t)), d = d0 + s * L * t, y = Math.cos(abre * (.75 + .5 * t)) * L * t - .06;
      for (const l of [-1, 1]) { const x = X * d + gx * l, z = Z * d + gz * l, h = Math.hypot(x, z); p.push(x, y, z); const m = Math.hypot(x * 1.3, .75 + y * .3, z * 1.3); n.push(x * 1.3 / m, (.75 + y * .3) / m, z * 1.3 / m); u.push((cual + .5 + l * vuelta * .497) / 2, .004 + t * .99); const o = (.40 + .60 * t) * (.66 + .34 * Math.min(1, h * 1.5 + t * .35)); c.push(o, o, o); } }
    for (let i = 0; i < 2; i++) { const e = b + i * 2; idx.push(e, e + 1, e + 3, e, e + 3, e + 2); }
  }
  return geometria(p, n, u, c, idx);
}
// Con el aire de la hierba, pero más tiesa
function ramaje() {
  const mat = new THREE.MeshLambertMaterial({ map: ramos.value, alphaTest: .38, side: THREE.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (s) => { conAire(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${AIRE}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 pie = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, w = aireEn(pie, position.x * 5. + position.z * 4.); w.xz *= .34 / (1. + length(w.xz) * .4); float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz), h = max(position.y, 0.); vec3 q = vec3(w.x, -.5 * dot(w.xz, w.xz), w.z) * h * h * sy;
        transformed += vec3(dot(instanceMatrix[0].xyz, q) / (sx * sx), dot(instanceMatrix[1].xyz, q) / (sy * sy), dot(instanceMatrix[2].xyz, q) / (sx * sx)); }
      #endif`);
    s.fragmentShader = traslucida(s.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL).replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 tx = vMapUv * vec2(1024., 512.), a = dFdx(tx), b = dFdy(tx); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(a, a), dot(b, b)))) * .32; }`)); };
  mat.customProgramCacheKey = () => 'ramaje'; return perforable(mat);
}
export function tronco(tramos, abajo, arriba) { // tramos: x, y, z, largo, radio abajo, radio arriba, giro x, giro z
  const l = tramos.map(([x, y, z, h, r1, r2, rx, rz]) => { const g = new THREE.CylinderGeometry(r2, r1, h, 9, 1, true), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r1 * 5)), u.getY(i) * h / 1.5); g.translate(0, h / 2, 0); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; }), g = mergeGeometries(l);
  const p = g.attributes.position, c = [], A = new THREE.Color(abajo), B = new THREE.Color(arriba), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.lerpColors(A, B, Math.min(1, Math.max(0, p.getY(i) / 5))); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return Object.assign(g, { colores: [abajo, arriba] });
}
// Tres árboles: melojo ancho, melojo alto y pino. Cada uno con racimos sueltos para que la silueta sea irregular.
function especies(k) {
  const racimos = (sem, n, f) => { const r = azar(sem); return Array.from({ length: n }, (_, i) => f(i / (n - 1), r, i)); };
  const ancho = racimos(5, 17, (t, r, i) => { const a = i * 2.4, d = Math.sqrt(1 - Math.abs(t * 1.55 - .62) ** 1.6 * .72) * 2.15 * (.72 + r() * .4); return [Math.cos(a) * d * (t > .9 ? .3 : 1), 3.2 + t * 3.5 + r() * .4, Math.sin(a) * d * (t > .9 ? .3 : 1), .95 + r() * .45]; });
  const alto = racimos(9, 16, (t, r, i) => { const a = i * 2.4 + 1, d = (1.55 - t * 1.05) * (.7 + r() * .5); return [Math.cos(a) * d, 2.7 + t * 5 + r() * .4, Math.sin(a) * d, .85 + r() * .4]; });
  const pino = racimos(13, 15, (t, r, i) => { const a = i * 2.4 + .5, d = (1.75 - t * 1.45) * (.75 + r() * .4); return [Math.cos(a) * d, 4 + t * 4.2, Math.sin(a) * d, .7 + (1 - t) * .3 + r() * .15]; });
  const R = '#5d5145', G = '#75695a', P = ['#5a4a3d', '#a5683f'], de = (sem, bolas, hoja, mas) => crecer(azar(sem), bolas, { hoja: CELDA_HOJA[hoja], colores: [R, G], ...mas }); // ramas: el mismo árbol, para verlo de cerca
  return [
    { ramas: de(177, ancho, 'roble', { pie: .205, rama: 2.1, sube: .75, serpea: .16 }), copa: copa(azar(77), ancho, 17 * k, .5, 'roble'), tronco: tronco([[0, -.5, 0, 3.9, .24, .15, .03, .04], [0, 2.4, 0, 2.6, .13, .05, .6, .3], [0, 2.3, 0, 2.7, .13, .05, -.5, -.6], [0, 2.9, 0, 2.8, .12, .04, .1, .65], [0, 2.7, 0, 2.5, .11, .04, -.6, .3]], R, G) },
    { ramas: de(178, alto, 'roble', { pie: .175, rama: 2.3, sube: .9, serpea: .12 }), copa: copa(azar(78), alto, 18 * k, .47, 'roble'), tronco: tronco([[0, -.5, 0, 5.6, .2, .1, -.03, .03], [0, 2.8, 0, 2.2, .1, .04, .6, .2], [0, 3.6, 0, 2.2, .09, .04, -.5, -.5], [0, 4.2, 0, 2.6, .09, .03, .1, .3]], R, G) },
    { ramas: de(179, pino, 'pino', { pie: .175, rama: 3.3, sube: .3, serpea: .05, tam: .31, cubre: 30, aplasta: .55, sombra: .36, secas: 9, colores: P }), copa: copa(azar(79), pino, 24 * k, .5, 'pino', { aplasta: .55, sombra: .36 }), tronco: tronco([[0, -.5, 0, 8.4, .2, .06, .01, -.02], [0, 4.1, 0, 1.7, .07, .03, 1.2, .3], [0, 4.6, 0, 1.6, .07, .03, -1.1, -.4], [0, 5.3, 0, 1.4, .06, .03, .2, 1.2]], '#5a4a3d', '#a5683f') },
  ];
}
const manchaPino = (x, z) => Math.sin(x * .0071 + 1.3) + Math.sin(z * .0093 - x * .0031) + Math.sin((x + z) * .0173) * .6; // pinos en rodales
const especie = (x, z, t) => manchaPino(x, z) + (t - .5) * .9 > 1.25 ? 2 : (t * 13.7) % 1 < .6 ? 0 : 1;
export const corteza = (pino) => posar(deCorteza(new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9) }), pino), .5);
const matTronco = {}; // uno para los pinos y otro para los demás; el tono sale de los vértices y la textura solo lo modula
export const materialTronco = (pino = false) => matTronco[pino] ||= perforable(corteza(pino));
// Granito de los bolos: grano, manchas de humedad y líquenes, proyectados desde los tres ejes y fijos al mundo
function granito(ruido) {
  const m = new THREE.MeshStandardMaterial({ color: 0xa89d8c, roughness: 1, envMapIntensity: .4 });
  m.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido }; usarSuelo(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR, vRn; varying float vAlto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = (instanceMatrix * vec4(position, 1.)).xyz; vRn = mat3(instanceMatrix) * normal; vAlto = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      ${SUELO_PARS}
      uniform sampler2D ruido; varying vec3 vR, vRn; varying float vAlto;
      vec3 tresEjes(vec3 p, vec3 w){ return texture2D(ruido, p.zy).rgb * w.x + texture2D(ruido, p.xz).rgb * w.y + texture2D(ruido, p.xy).rgb * w.z; }`)
      .replace('#include <map_fragment>', /* glsl */`vec3 rn = normalize(vRn), rw = pow(abs(rn), vec3(4.)); rw /= rw.x + rw.y + rw.z;
        vec3 ra = smoothstep(.25, .75, tresEjes(vR * .16, rw)), rb = smoothstep(.22, .78, tresEjes(vR * .55 + 3.1, rw)); // el ruido queda cerca de la media: se abre el contraste
        float grieta = 1. - smoothstep(.0, .05, abs(ra.r - .5 + (rb.g - .5) * .16));
        diffuseColor.rgb *= (.74 + .46 * ra.r + .16 * rb.r) * (.88 + .22 * rb.b) * (1. - .45 * grieta) * mix(vec3(1.), vec3(1.06, 1., .90), ra.g);
        float liquen = smoothstep(.54, .68, ra.g * .4 + rb.g * .6) * smoothstep(-.1, .6, rn.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .37, .22) * (.7 + .6 * rb.b), liquen * .6);
        float hay = enCuadro(vR.xz); vec4 sl = sueloEn(vR); // el pie: musgo y, abajo, tierra del color del suelo; lejos del coche, sin mapa, solo más oscuro
        float verdin = smoothstep(.50, .72, rb.g * .5 + ra.b * .3 + (1. - smoothstep(.1, .8, sl.a)) * .28) * hay; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.060, .072, .022), vec3(.165, .180, .060), rb.b), verdin * .7);
        diffuseColor.rgb = mix(diffuseColor.rgb, sl.rgb * (.7 + .5 * rb.b), (1. - smoothstep(.0, .34, sl.a + (rb.g - .5) * .30 + (ra.r - .5) * .16)) * hay * .9) * (1. - .35 * hay * exp(-max(sl.a, 0.) * 9.));
        diffuseColor.rgb *= mix(vec3(.50, .47, .38), vec3(1.), max(hay, smoothstep(-.05, .30, vAlto + (rb.g - .5) * .3)));
        float alt = (rb.r * .06 - grieta * .035) * exp(-length(vViewPosition) * .022); // de lejos el relieve centellearía`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), q1 = cross(sy, normal), q2 = cross(normal, sx); float de = dot(sx, q1) * faceDirection;
          vec3 nn = abs(de) * normal - sign(de) * (dFdx(alt) * q1 + dFdy(alt) * q2); float ln = length(nn); if (ln > 1e-9) normal = nn / ln; }`);
  };
  return m;
}
export const NORMAL = 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;';
// Las hojas dejan pasar luz: a contraluz brillan, y la cara en sombra se tiñe de verde claro
export const traslucida = (f) => '#define SOMBRA_HOJA\n' + f.replace('#include <lights_lambert_pars_fragment>', /* glsl */`#include <lights_lambert_pars_fragment>
  void RE_Direct_Hoja(const in IncidentLight luz, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in LambertMaterial m, inout ReflectedLight r) {
    RE_Direct_Lambert(luz, p, n, v, cn, m, r);
    float detras = saturate(-dot(n, luz.direction) * .75 + .25), contra = pow(saturate(-dot(v, luz.direction)), 3.);
    r.directDiffuse += luz.color * BRDF_Lambert(m.diffuseColor) * detras * (.35 + 1.1 * contra) * vec3(1.10, 1.12, .50);
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Hoja`);
const MEDIO = 4.7, CENTRO = 4.25, ALTA = .62; // encuadre de las láminas lejanas y ángulo (rad) de la vista desde arriba

export class Vegetacion {
  constructor(mundo, grupo, renderer, hojas, ruido, calidad = 1) {
    this.m = mundo; this.g = grupo; this.teselas = new Map(); this.puestas = 0; this.medio = MEDIO; this.centro = CENTRO; // puestas: cuántas teselas se han sembrado, para saber si la sombra lejana está al día
    this.ult = new THREE.Vector3(1e9, 0, 0); this.calidad = calidad; this.obra = null; // obra: la tesela a medio sembrar
    this.radio = RADIO * (calidad < 1 ? .6 : 1); this.cerca = calidad < 1 ? 100 : CERCA; this.orla = calidad < 1 ? 90 : 170; this.t = { value: 0 };
    const viento = (m, k, hoja = true) => { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.t = this.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n float fa = instanceMatrix[3].x*.35 + instanceMatrix[3].z*.21; transformed.xz += vec2(sin(t*1.3+fa+position.y), cos(t*1.1+fa))*${k}*max(position.y-1.,0.);\n#endif`);
      if (hoja) s.fragmentShader = traslucida(s.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL)); }; return perforable(m); };
    const follaje = (color) => new THREE.MeshLambertMaterial({ map: hojas, alphaTest: .4, side: THREE.DoubleSide, color, vertexColors: true });
    const pasoL = this.pasoL = [this.cerca - 30, this.cerca - 13], [deHoja, deTronco] = [() => viento(follaje(0xffffff), '.012'), (pino) => viento(corteza(pino), '.012', false)]; // pasoL: del árbol sencillo a la lámina; de las ramas al sencillo, `detalle`. Los rodales se rehacen cada 12 m, de ahí que acabe antes
    const cuerpo = (f) => fundir(f, { nace: detalle, muere: pasoL }), junto = (f) => fundir(f, { muere: detalle }), mHoja = cuerpo(deHoja()), mHojaR = junto(deHoja()), troncos = [false, true].map(p => cuerpo(deTronco(p))), troncosR = [false, true].map(p => junto(deTronco(p)));
    const mBaja = viento(follaje(0xffffff), '.03'), mTronco = materialTronco();
    const esp = especies(calidad < 1 ? .55 : 1); for (const e of esp) barajar(e.copa, azar(3));
    this.arboles = esp.map((e, i) => new Rodal(grupo, [[e.copa, mHoja, { tinte: true, parte: calidad < 1 ? .45 : .6 }], [e.tronco, troncos[+(i === 2)]]], TOPE, { desde: () => detalle.value.x, hasta: () => pasoL[1] }));
    this.ramas = esp.map((e, i) => new Rodal(grupo, [[e.ramas.copa, mHojaR, { tinte: true }], [e.ramas.tronco, troncosR[+(i === 2)]]], 800, { sombra: false, hasta: () => detalle.value.y })); // la sombra la da el sencillo
    for (const [l, n] of [[this.ramas, -2], [this.arboles, -1]]) for (const r of l) for (const o of r.vista.mallas) o.renderOrder = n;
    this.matas = new Rodal(grupo, [[copa(azar(5), [[0, .35, 0, .6], [.55, .25, .3, .45], [-.45, .25, -.35, .48], [.1, .25, -.6, .4], [-.3, .3, .5, .42]], 26, .3, 'mata', { sombra: .35 }), mBaja, { tinte: true }]], TOPE);
    this.helechos = new Rodal(grupo, [[helecho(azar(6)), mBaja, { tinte: true }]], TOPE, { sombra: false });
    const ico = new THREE.IcosahedronGeometry(1, 5); ico.deleteAttribute('uv'); ico.deleteAttribute('normal'); const gRoca = mergeVertices(ico, 1e-3), pr = gRoca.attributes.position, sem = (x, y, z) => Math.sin(x * 2.3 + y * 1.7) * .13 + Math.sin(z * 3.1 - x * 1.9) * .1 + Math.sin(y * 4.3 + z * 2.2) * .06 + Math.sin(x * 9 + z * 7) * Math.sin(y * 8) * .02 - Math.max(0, x * .8 + z * .5 - .62) * .55 - Math.max(0, z * .85 - x * .4 - .7) * .6; // bolo redondeado, con un par de caras partidas
    for (let i = 0; i < pr.count; i++) { const x = pr.getX(i), y = pr.getY(i), z = pr.getZ(i), k = 1 + sem(x, y, z); pr.setXYZ(i, x * k, y * k * .72, z * k); } gRoca.computeVertexNormals();
    this.rocas = new Rodal(grupo, [[gRoca, granito(ruido)]], TOPE);
    // matorral del borde de la carretera, en modelos de un metro de alto: escobas, zarzas y brotes de roble
    const bajo = calidad < 1 ? .55 : 1, rodal = (g, m = mBaja) => new Rodal(grupo, [[g, m, { tinte: true }]], TOPE);
    this.orilla = !mundo.margen ? [] : [rodal(escoba(azar(21), Math.round(23 * bajo)), ramaje()),
      rodal(copa(azar(22), [[0, .34, 0, .46], [.5, .24, .2, .36], [-.45, .26, -.25, .38], [.1, .22, -.5, .34], [-.2, .3, .45, .38], [.35, .5, -.15, .3], [-.15, .62, .05, .32]], 44 * bajo, .2, 'mata', { sombra: .3 })),
      rodal(copa(azar(23), [[0, .3, 0, .3], [.2, .45, .1, .3], [-.2, .5, -.1, .3], [.05, .72, .02, .27], [-.05, .4, .25, .27], [.1, .55, -.22, .26]], 70 * bajo, .19, 'roble', { sombra: .36 })), this.helechos];
    this.rodales = [...this.arboles, ...this.ramas, this.matas, this.helechos, this.rocas, ...this.orilla.slice(0, 3)];
    this.#lamina(renderer, esp, hojas, mTronco);
  }
  // Árboles lejanos: láminas que miran a la cámara, pintadas a partir de los árboles 3D de lado y desde arriba
  #lamina(renderer, esp, hojas, mt) {
    const T = 256, rt = new THREE.WebGLRenderTarget(T * 3, T * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType });
    const cam = new THREE.OrthographicCamera(-MEDIO, MEDIO, MEDIO, -MEDIO, .1, 60), mh = new THREE.MeshBasicMaterial({ map: hojas, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }), mb = new THREE.MeshBasicMaterial({ vertexColors: true });
    const tm = renderer.toneMapping, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x5a6630, 0); renderer.setRenderTarget(rt); renderer.clear();
    const auto = renderer.autoClear; renderer.autoClear = false; rt.scissorTest = true;
    esp.forEach((e, i) => [.1, ALTA].forEach((a, j) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(e.copa, mh), new THREE.Mesh(e.tronco, mb)); cam.position.set(0, CENTRO + Math.sin(a) * 30, Math.cos(a) * 30); cam.lookAt(0, CENTRO, 0); rt.viewport.set(i * T, j * T, T, T); rt.scissor.set(i * T, j * T, T, T); renderer.setRenderTarget(rt); renderer.render(s, cam); }));
    renderer.autoClear = auto; renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.setClearColor(cc, ca);
    this.gLam = new THREE.PlaneGeometry(2, 2);
    this.mLam = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: .35, color: 0xd2d2d2 });
    this.mLam.onBeforeCompile = (s) => {
      s.uniforms.ojo = this.ojo = ojo;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 ojo; attribute float esp;').replace('#include <project_vertex>', /* glsl */`
        vec4 pie = modelMatrix * instanceMatrix[3]; float tam = length(instanceMatrix[0].xyz), alt = length(instanceMatrix[1].xyz);
        vec3 cen = pie.xyz + vec3(0., ${CENTRO.toFixed(2)} * alt, 0.), haciaCam = normalize(cameraPosition - cen);
        vec3 der = normalize(cross(vec3(0., 1., 0.), haciaCam)), arr = cross(haciaCam, der);
        vec4 mvPosition = viewMatrix * vec4(cen + der * position.x * ${MEDIO.toFixed(2)} * tam + arr * position.y * ${MEDIO.toFixed(2)} * alt, 1.);
        gl_Position = projectionMatrix * mvPosition; if (distance(pie.xz, ojo.xz) < ${this.pasoL[0].toFixed(1)}) gl_Position = vec4(2., 2., 2., 1.);
        vMapUv = (uv + vec2(esp, step(.33, haciaCam.y))) / vec2(3., 2.);
        vNormal = normalize(mat3(viewMatrix) * (der * position.x * .8 + arr * position.y * .6 + haciaCam * .35 + vec3(0., .55, 0.)));`);
      s.fragmentShader = traslucida(s.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL));
    };
    if (this.calidad < 1) this.mLam.color.setRGB(.86, .80, .60); // más cerca se nota la diferencia de tono con los de verdad
    nevable(fundir(perforable(this.mLam), { nace: this.pasoL }), { hoja: true, lejos: true }); // sus mallas se crean sobre la marcha
  }
  *#tesela(i, j) { // cede el paso cada poco, para sembrarla entre varios fotogramas
    const m = this.m, x0 = i * LADO, z0 = j * LADO, r = azar(i * 7919 + j * 104729), medidos = yield* medir(m, i, j), arb = medidos?.arb || [], mat = medidos?.mat || [], roc = []; // en lo medido solo se siembran al azar los bolos y las matas bajas
    const libre = (x, z, d) => { if (enCalle(m, x, z) || enClaro(m, x, z)) return false; for (const p of m.cerca(x, z, 30)) if (p.d < d) return false; for (const c of m.casasCerca(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.a / 2 + 3) return false; return true; };
    const caben = 1150 * (this.calidad < 1 ? .6 : 1);
    for (let k = 0; k < caben; k++) {
      if (k % 32 === 31) yield;
      const x = x0 + r() * LADO, z = z0 + r() * LADO, q = r(), e = r(), gi = r(), to = r(); if (Math.abs(x) > m.medio - 30 || Math.abs(z) > m.medio - 30) continue;
      const b = m.mascara(m.bosque, x, z), rc = m.mascara(m.roca, x, z);
      if (q < (b - .15) * 1.25) { if (!medidos && libre(x, z, 5.6)) { const y = m.altura(x, z); if (y > m.nivelEn(x, z) + .5) arb.push(x, y, z, .62 + e * .75, gi * 6.283, to); } }
      else if (e < .28 && b < .5) { const tam = .5 + to * 1.1 * (to > .8 ? 1.7 : 1); if (medidos && gi >= rc * .55 + .04 && tam > .95) continue; if (libre(x, z, 4.6 + tam * 1.3)) { const y = m.altura(x, z); if (y > m.nivelEn(x, z) + .3) (gi < rc * .55 + .04 ? roc : mat).push(x, y, z, tam, gi * 40, to); } }
    }
    const n = arb.length / 6, es = Float32Array.from({ length: n }, (_, k) => medidos?.esp?.[k] ?? especie(arb[k * 6], arb[k * 6 + 2], arb[k * 6 + 5])), o = { i, j, arb, mat, roc, es, orl: medidos?.orl || [], malla: null };
    if (n) {
      const gl = this.gLam.clone(), l = new THREE.InstancedMesh(gl, this.mLam, n), M = new THREE.Matrix4(), c = new THREE.Color();
      for (let k = 0; k < n; k++) { if (k % 128 === 127) yield; matriz(M, arb, k); M.elements[12] -= x0; M.elements[14] -= z0; l.setMatrixAt(k, M); l.setColorAt(k, tinte(c, arb[k * 6 + 5], es[k])); }
      gl.setAttribute('esp', new THREE.InstancedBufferAttribute(es, 1));
      l.position.set(x0, 0, z0); l.computeBoundingSphere(); l.boundingSphere.radius += 12; this.g.add(l); o.malla = l;
    }
    return o;
  }
  actualizar(cam, dt, cupo = 1) {
    this.t.value += dt; ojo.value.copy(cam); acercar(dt);
    const ci = Math.floor(cam.x / LADO), cj = Math.floor(cam.z / LADO), R = Math.ceil(this.radio / LADO); let faltan = [];
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const d = Math.hypot(a, b); if (d * LADO > this.radio) continue; const k = (ci + a) * 1000 + cj + b; if (!this.teselas.has(k)) faltan.push([d, k, ci + a, cj + b]); }
    faltan.sort((a, b) => a[0] - b[0]);
    const fin = performance.now() + SIEMBRA, lejos = (o) => Math.hypot(o.i - ci, o.j - cj) * LADO > this.radio + LADO; if (this.obra && lejos(this.obra)) this.obra = null;
    for (let n = 0; n < cupo; n++) { // con cupo de una, a ratos de SIEMBRA ms: entera son decenas de milisegundos y daría un tirón
      if (!this.obra) { const f = faltan.find(f => !this.teselas.has(f[1])); if (!f) break; const [, k, i, j] = f; this.obra = { k, i, j, pasos: this.#tesela(i, j) }; }
      const { k, i, j, pasos } = this.obra; let r; do r = pasos.next(); while (!r.done && (cupo > 1 || performance.now() < fin)); if (!r.done) break;
      this.obra = null; this.teselas.set(k, r.value); this.puestas++; if (Math.hypot(i - ci, j - cj) < 2) this.ult.x = 1e9;
    }
    if (Math.hypot(cam.x - this.ult.x, cam.z - this.ult.z) > 12) {
      for (const [k, t] of this.teselas) if (Math.hypot(t.i - ci, t.j - cj) * LADO > this.radio + 2 * LADO) { if (t.malla) { this.g.remove(t.malla); t.malla.geometry.dispose(); for (const o of [t.malla, t.enSol, t.enAlto]) o?.dispose(); } this.teselas.delete(k); }
      this.#cerca(cam, ci, cj);
    }
    return faltan.length;
  }
  #cerca(cam, ci, cj) {
    this.ult.copy(cam);
    const M = new THREE.Matrix4(), c = new THREE.Color(); for (const r of this.rodales) r.limpiar();
    const junto = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = this.teselas.get((ci + a) * 1000 + cj + b), l = t?.arb; for (let k = 0; k < l?.length; k += 6) { const d = (l[k] - cam.x) ** 2 + (l[k + 2] - cam.z) ** 2; if (d < this.cerca * this.cerca) junto.push({ d, t, k: k / 6 }); } }
    junto.sort((a, b) => a.d - b.d); repartir(junto.filter(a => a.d < 3600).map(a => a.d)); const tope = (alcance() + 13) ** 2; // de cerca a lejos: lo de delante se pinta antes y lo que tapa ya no se calcula
    for (const { d, t, k } of junto) { const e = t.es[k]; matriz(M, t.arb, k); this.arboles[e].poner(M, tinte(c, t.arb[k * 6 + 5], e)); if (d < tope) this.ramas[e].poner(M, c); }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const t = this.teselas.get((ci + a) * 1000 + cj + b); if (!t) continue;
      const cada = (l, d, f) => { for (let k = 0; k < l.length / 6; k++) if ((l[k * 6] - cam.x) ** 2 + (l[k * 6 + 2] - cam.z) ** 2 < d * d) f(k, l[k * 6 + 5]); };
      cada(t.mat, 120, (k, q) => { matriz(M, t.mat, k); if ((q * 7.1) % 1 < .42) this.helechos.poner(M, (q * 3.3) % 1 < .45 ? c.setRGB(1.25, .60, .28) : c.setRGB(.72, .72, .46)); else this.matas.poner(M, c.setRGB(.72 + q * .5, .78 + q * .22, .5 + q * .15)); });
      t.orl.forEach((l, i) => cada(l, this.orla, (k, q) => { matriz(M, l, k); const h = l[k * 6 + 3]; if (i === 3) M.scale(ALZA.setScalar(Math.max(.6, h / .5) / h)); this.orilla[i].poner(M, MATIZ[i](c, q, (q * 5.3) % 1)); }));
      cada(t.roc, 190, (k) => { matriz(M, t.roc, k); this.rocas.poner(M); });
    }
  }
  // Dónde se apoyan los troncos y las rocas a menos de d metros: f(x, z, tamaño, si es roca)
  apoyos(x, z, d, f) {
    for (let i = Math.floor((x - d) / LADO); i <= Math.floor((x + d) / LADO); i++) for (let j = Math.floor((z - d) / LADO); j <= Math.floor((z + d) / LADO); j++) { const t = this.teselas.get(i * 1000 + j); if (!t) continue; for (const l of [t.arb, t.roc]) for (let k = 0; k < l.length; k += 6) if (Math.abs(l[k] - x) < d && Math.abs(l[k + 2] - z) < d) f(l[k], l[k + 2], l[k + 3], l === t.roc); }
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
const ALZA = new THREE.Vector3(), MATIZ = [ // color de cada clase del borde: escoba verde grisácea y alguna seca, zarza oscura, brote de roble y helecho, a veces ya pardo
  (c, q, b) => b > .84 ? c.setRGB(1.7, 1.15, .92) : c.setRGB(1.2 + q * .3, 1.06 + q * .18, .98 + b * .25), (c, q, b) => c.setRGB(.40 + q * .2, .48 + q * .14, .34 + b * .12),
  (c, q, b) => c.setRGB(.52 + q * .2, .66 + q * .12, .42 + b * .14), (c, q, b) => b < .5 ? c.setRGB(1.2, .66, .32) : c.setRGB(.72, .74, .44)];
function tinte(c, t, e) { // el roble va del verde al ocre; el pino, más frío y oscuro
  const a = (t * 7.3) % 1, b = (t * 3.7) % 1; if (e === 2) return c.setRGB(.46 + a * .16, .60 + a * .16, .52 + b * .16);
  return b > .9 ? c.setRGB(1.02, .72, .40) : c.setRGB(.47 + a * .24, .56 + a * .13, .44 + b * .22);
}

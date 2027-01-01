// Árboles con ramas de verdad para lo que pasa junto al coche: guía, ramas que llegan a cada racimo de la copa, ramillas y hojas en ellas.
// Crecen hacia los mismos racimos que el árbol sencillo de vegetacion.js, así que tienen la misma silueta y de uno a otro se pasa fundiéndolos.
import * as THREE from 'three';
import { fase } from './suave.js';

export const ojo = { value: new THREE.Vector3(1e9, 0, 0) }; // desde dónde se miden los niveles de detalle: el punto que sigue la cámara
const movil = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const LEJOS = movil ? 22 : 52, CUPO = movil ? 40 : 120; // metros hasta los que hay árboles con ramas y cuántos puede haber alrededor
export const detalle = { value: new THREE.Vector2(LEJOS * .72, LEJOS) }; // metros entre los que las ramas dejan paso al árbol sencillo
let meta = LEJOS;
export const alcance = () => Math.max(meta, detalle.value.y);
// En un bosque cerrado se encoge, para no pasarse del cupo: allí tampoco se ve más lejos. d2: distancias al cuadrado de los árboles de alrededor
export function repartir(d2) { meta = d2.length > CUPO ? Math.min(LEJOS, Math.max(LEJOS * .3, Math.sqrt(Float64Array.from(d2).sort()[CUPO]))) : LEJOS; }
export function acercar(dt) { const d = detalle.value, y = dt > 0 ? d.y + (meta - d.y) * (1 - Math.exp(-dt * 1.5)) : meta; d.set(y * .72, y); } // poco a poco: no se ve cambiar

// Funde un nivel con el siguiente, punto a punto y con el mismo tramado en los dos: lo que uno suelta lo pone el otro. nace y muere: [desde, hasta], en metros, o `detalle`, que cambia sobre la marcha
export function fundir(mat, { nace, muere }) {
  const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey() + `|funde${[nace, muere].map(q => q === detalle ? 'detalle' : q)}`, pasa = (q) => q === detalle ? 'smoothstep(detalle.x, detalle.y, dojo)' : `smoothstep(${q[0].toFixed(1)}, ${q[1].toFixed(1)}, dojo)`;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); s.uniforms.ojoFunde = ojo; s.uniforms.fase = fase; s.uniforms.detalle = detalle;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 ojoFunde; uniform vec2 detalle; varying vec2 vFunde;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float dojo = distance((modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz, ojoFunde.xz); vFunde = vec2(${nace ? pasa(nace) : '1.'}, ${muere ? pasa(muere) : '0.'}); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vFunde;${/uniform float fase;/.test(s.fragmentShader) ? '' : ' uniform float fase;'}`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        { float tr = fract(fase + 52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (tr >= vFunde.x || tr < vFunde.y) discard; }`);
  };
  mat.customProgramCacheKey = () => clave; return mat;
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
const pts = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), en = (l, t) => { const k = Math.min(l.length - 1.001, Math.max(0, t * (l.length - 1))), i = Math.floor(k); return new THREE.Vector3().lerpVectors(l[i], l[i + 1], k - i); };

// Un tallo que se afina siguiendo los puntos. radio(t, giro); el color va del pie a lo alto, como en el tronco sencillo
function tubo(g, l, radio, lados, [abajo, arriba], tono = 1) {
  let largo = 0; const b = g.p.length / 3, vueltas = Math.max(1, Math.round(radio(0, 0) * 5)), C = new THREE.Color();
  for (let i = 0; i < l.length; i++) {
    T.subVectors(l[Math.min(i + 1, l.length - 1)], l[Math.max(0, i - 1)]).normalize(); if (i) largo += l[i].distanceTo(l[i - 1]);
    if (!i) N.set(Math.abs(T.x) < .9 ? 1 : 0, 0, Math.abs(T.x) < .9 ? 0 : 1); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); const t = i / (l.length - 1); C.lerpColors(abajo, arriba, Math.min(1, Math.max(0, l[i].y / 5))).multiplyScalar(tono);
    for (let j = 0; j <= lados; j++) { const a = j / lados * 6.28319, r = radio(t, a); A.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); g.n.push(A.x, A.y, A.z); g.p.push(l[i].x + A.x * r, l[i].y + A.y * r, l[i].z + A.z * r); g.u.push(j / lados * vueltas, largo / 1.5); g.c.push(C.r, C.g, C.b); }
    if (i) for (let j = 0; j < lados; j++) { const q = b + (i - 1) * (lados + 1) + j, w = q + lados + 1; g.i.push(q, q + 1, w, q + 1, w + 1, w); }
  }
}
const nueva = () => ({ p: [], n: [], u: [], c: [], i: [] });
const cerrar = (g) => { const o = new THREE.BufferGeometry(); for (const [k, l, w] of [['position', g.p, 3], ['normal', g.n, 3], ['uv', g.u, 2], ['color', g.c, 3]]) o.setAttribute(k, new THREE.Float32BufferAttribute(l, w)); o.setIndex(g.i); return o; };

// bolas: los racimos [x, y, z, radio]. pie: radio del tronco abajo; rama: altura de la primera; sube: cuánto más abajo que su racimo nace cada rama, por metro de distancia;
// serpea: lo torcidas que son; hoja: celda del follaje; tam y cubre: medio lado de cada ramito y cuánto tapan; secas: muñones bajo la copa; k: cantidad (menos en el móvil). Devuelve { copa, tronco }
export function crecer(r, bolas, { pie, rama, sube = .8, serpea = .12, hoja: [cu, cv], tam = .33, cubre = 24, aplasta = .82, sombra = .42, secas = 0, colores, k = movil ? .55 : 1 }) {
  const madera = nueva(), copa = nueva(), col = colores.map(c => new THREE.Color(c)), v = new THREE.Vector3(), fino = k < 1;
  let y0 = 1e9, y1 = -1e9, mx = 0, mz = 0; for (const [x, y, z, R] of bolas) { y0 = Math.min(y0, y - R * aplasta); y1 = Math.max(y1, y + R * aplasta); mx += x / bolas.length; mz += z / bolas.length; }
  const my = y0 + (y1 - y0) * .35, ancho = Math.max(...bolas.map(([x, , z, R]) => Math.hypot(x - mx, z - mz) + R)), cima = bolas.reduce((a, b) => b[1] > a[1] ? b : a), ph = r() * 6, tuerce = serpea * .9;
  const guia = pts(fino ? 6 : 10, (t) => { const c = t * t, o = Math.sin(t * 3.1416) * tuerce; return new THREE.Vector3(cima[0] * c + Math.sin(t * 7 + ph) * o, -.5 + t * (cima[1] + .5), cima[2] * c + Math.cos(t * 6 + ph * 1.7) * o); });
  const gordo = (t) => pie * (1 - t * .93) ** .85 + .008; // las raíces abren el pie
  tubo(madera, guia, (t, a) => { const y = -.5 + t * (cima[1] + .5); return gordo(t) * (1 + Math.max(0, .9 - y) ** 2 * .42 * (1 + .45 * Math.sin(a * 3 + ph))); }, fino ? 6 : 10, col);
  // Ramito de hojas: algo plegado, para que no se vea plano. Luz y oscuridad, como en la copa sencilla
  const ramito = (X, Y, W, [bx, by, bz, br]) => {
    A.set(X - bx, (Y - by) / aplasta, W - bz); const d = A.length(); A.divideScalar(Math.max(d, 1e-3)); Q.setFromUnitVectors(Z, N.copy(A).add(v.set(r() - .5, r() - .25, r() - .5).multiplyScalar(1.5)).normalize());
    const s = tam * (.7 + .6 * r()), giro = r() * 6.283, c = Math.cos(giro), e = Math.sin(giro), b = copa.p.length / 3, ay = A.y, pliega = s * .34;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set((i * c - j * e) * s, (i * e + j * c) * s, i * j > 0 ? -pliega : pliega * .3).applyQuaternion(Q); const x = X + v.x, y = Y + v.y, z = W + v.z; copa.p.push(x, y, z);
      N.set((x - bx) / br * .75 + (x - mx) / ancho * .6, (y - by) / br * .75 + (y - my) / (y1 - y0) * .9 + .25, (z - bz) / br * .75 + (z - mz) / ancho * .6).normalize(); copa.n.push(N.x, N.y, N.z);
      const fuera = Math.min(1, Math.hypot((x - mx) / ancho, (y - my) / (y1 - my))), alto = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), o = sombra + (1 - sombra) * Math.min(1, .25 + fuera * .45 + alto * .5) * (.62 + .38 * Math.min(1, d / br + ay * .35));
      copa.c.push(o, o, o); copa.u.push((cu + (i + 1) / 2) / 2, (cv + (j + 1) / 2) / 2);
    }
    copa.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (const bola of bolas) {
    const [bx, by, bz, br] = bola, fin = new THREE.Vector3(bx, by, bz); let t = .9; for (let i = 0; i < 4; i++) { const g = en(guia, t), y = Math.max(rama, by - Math.hypot(bx - g.x, bz - g.z) * sube); t = Math.min(.94, (y + .5) / (cima[1] + .5)); }
    const ini = en(guia, t), largo = ini.distanceTo(fin), R0 = Math.min(gordo(t) * .66, .022 + largo * .024), lado = r() * 6.283, tira = (.5 + r()) * serpea * largo;
    const brazo = bola === cima ? [ini, fin] : pts(fino ? 3 : 6, (q) => { const o = Math.sin(q * 3.1416) * tira + Math.sin(q * 9 + lado) * serpea * .12 * largo * q; return new THREE.Vector3(ini.x + (bx - ini.x) * q ** .85 + Math.cos(lado) * o, ini.y + (by - ini.y) * q ** 1.2 - Math.sin(q * 3.1416) * largo * .03, ini.z + (bz - ini.z) * q ** .85 + Math.sin(lado) * o); });
    if (bola !== cima) tubo(madera, brazo, (q) => R0 * (1 - q * .72) * (1 + Math.max(0, .12 - q) * 3.5), fino ? 4 : 6, col); // el arranque, algo más grueso
    const n = Math.round((fino ? 4 : 7) * Math.min(1.2, br)), hojas = Math.round(cubre * br * br / (tam * tam) * .25 * k), des = r() * 6.283;
    for (let i = 0; i < n; i++) {
      const a = des + i * 2.4, e = 1 - 1.75 * (i + .5) / n, h = Math.sqrt(1 - e * e), de = en(brazo, .5 + .5 * r()), L = br * (.72 + r() * .2), a2 = new THREE.Vector3(bx + Math.cos(a) * h * L, by + e * L * aplasta + .06, bz + Math.sin(a) * h * L);
      const ramilla = pts(2, (q) => new THREE.Vector3().lerpVectors(de, a2, q).add(v.set(0, Math.sin(q * 3.1416) * L * .12, 0))); tubo(madera, ramilla, (q) => Math.min(.016, R0 * .5) * (1 - q * .72), 3, col, .85);
      for (let j = Math.round(hojas * .6 / n); j > 0; j--) { const p = en(ramilla, .35 + .68 * Math.sqrt(r())), m = br * .22; ramito(p.x + (r() - .5) * m, p.y + (r() - .5) * m, p.z + (r() - .5) * m, bola); }
    }
    for (let j = Math.round(hojas * .4); j > 0; j--) { const th = r() * 6.283, f = Math.acos(1 - 1.8 * r()), d = br * (.55 + .45 * Math.sqrt(r())); ramito(bx + Math.sin(f) * Math.cos(th) * d, by + Math.cos(f) * d * aplasta, bz + Math.sin(f) * Math.sin(th) * d, bola); }
  }
  for (let i = 0; i < secas; i++) { const t = (rama * (.45 + .6 * r()) + .5) / (cima[1] + .5), de = en(guia, t), a = i * 2.4 + r(), L = .35 + r() * .7; tubo(madera, pts(2, (q) => new THREE.Vector3(de.x + Math.cos(a) * L * q, de.y + L * q * (.12 - .22 * q), de.z + Math.sin(a) * L * q)), (q) => .022 * (1 - q * .7), 3, col, .7); }
  return { copa: cerrar(copa), tronco: cerrar(madera) };
}

// Calzada, quitamiedos, señales, meta y pueblos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { movil } from './ligero.js';
import { azar, enPuente, riel, tablero } from './mundo.js';
import { enCalle, enPueblo, metido } from './asentar.js';
import { margenEn } from './margenes.js';
import { perforable } from './maqueta.js';
import { calzada } from './nieve.js';
import { colorAsfalto, usarAsfalto, foto } from './firmes.js';
import { piedra, lienzo, textura } from './texturas.js';
import { deFoto, LADO } from './muros.js';

// Rayas de la carretera medida, pintadas donde están: trazos de 1 m cada 3 en el eje y de medio metro cada uno en los bordes con entradas
const TAPA = '\n#define TAPA(x, a, b, w) clamp((min(x + (w) * .5, b) - max(x - (w) * .5, a)) / (w), 0., 1.)\n';
const RAYAS = /* glsl */`
  { vec2 af = max(fwidth(cinta.xy), vec2(.004)); float md = cinta.z;
    #define TRAZO(per, lar) mix(TAPA(mod(cinta.y, per), 0., lar, min(af.y, per)), lar / per, smoothstep(.35, 1., af.y / per))
    float eje = pinta.x > 1.5 ? 1. : pinta.x > .5 ? TRAZO(3., 1.) : 0., bi = pinta.y > 1.5 ? 1. : pinta.y > .5 ? TRAZO(1., .5) : 0., bd = pinta.z > 1.5 ? 1. : pinta.z > .5 ? TRAZO(1., .5) : 0.;
    raya = eje * TAPA(cinta.x, -.055, .055, af.x) + bi * TAPA(cinta.x + md - pinta.w, -.05, .05, af.x) + bd * TAPA(cinta.x - md + pinta.w, -.05, .05, af.x); raya = min(1., raya); }`;

// Rayas de las demás vías, que no están medidas: bordes continuos y eje de 4,6 m cada 12, sobre una calzada de 6,8 m
const RAYAS_TIPO = /* glsl */`
  { vec2 p = vec2(abs(vMapUv.x - .5) * 6.8, fract(vMapUv.y) * 12.), af = max(fwidth(vec2(vMapUv.x * 6.8, vMapUv.y * 12.)), vec2(.004));
    float t = mix(TAPA(p.y, 1.2, 5.76, min(af.y, 12.)), .38, smoothstep(2., 6., af.y));
    raya = max(TAPA(p.x, 3.07, 3.18, af.x), TAPA(p.x, -.055, .055, af.x) * t); }`;

// La calzada: asfalto escaneado con zonas gastadas y manchas fijas al mundo, rodadas pulidas y algo más oscuras, tierra en los bordes y pintura comida por el grano
function gastar(mat, ruido, medida) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido }; usarAsfalto(s, '(1. - .45 * huella) * (1. - .5 * raya) * (1. - nieve)');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSuelo;' + (medida ? 'attribute vec4 trazo, tinta; varying vec4 cinta, pinta;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSuelo = (modelMatrix * vec4(position, 1.)).xz;' + (medida ? 'cinta = trazo; pinta = tinta;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D ruido; varying vec2 vSuelo;' + TAPA + (medida ? 'varying vec4 cinta, pinta;' : ''))
      .replace('#include <map_fragment>', /* glsl */`
        vec3 g1 = texture2D(ruido, vSuelo * .013).rgb, g2 = texture2D(ruido, vSuelo.yx * .11).rgb; float raya = 0., mancha = g1.r * .6 + g2.r * .4;
        float rueda = abs(abs(abs(vMapUv.x - .5) * 6.8 - 1.625) - .775), huella = 1. - smoothstep(.08, .52, rueda + (g2.r - .5) * .25);
        firme(vSuelo, smoothstep(.46, .62, mancha) * (1. - .55 * huella)); diffuseColor.rgb = fmColor;
        diffuseColor.rgb *= mix(vec3(.74, .75, .78), vec3(1.20, 1.18, 1.13), smoothstep(.28, .72, mancha)) * (1. - .16 * huella)${medida ? ' * mix(vec3(1.), vec3(1.38, 1.36, 1.31), cinta.w)' : ''};
        ${medida ? RAYAS : RAYAS_TIPO}
        float hondo = smoothstep(.55, 1.25, dot(fmColor, vec3(.33)) / mix(.117, .147, fmGasto)), comida = smoothstep(.50, .74, g2.g * .7 + g1.g * .3); // la pintura aguanta en lo alto del grano y se va de los huecos
        raya *= mix(1., hondo, .25 + .65 * comida) * (1. - .35 * comida); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76, .76, .72), raya * .9);
        float borde = abs(vMapUv.x - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .185, .155), smoothstep(.80, 1.08, borde + (g2.r - .5) * .5) * .5 * (1. - raya * .6));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(.42 + .58 * fmRugoso + (mancha - .5) * .25 - .05 * huella, .62, 1.);');
  };
  return mat;
}

// Qué raya toca en cada punto de una vía medida: [eje, borde izquierdo, borde derecho] con 0 sin raya, 1 discontinua, 2 continua; y metros del borde del asfalto a su raya
function rayasEn(v, s) {
  let eje = 1, bi = 2, bd = 2, r = v.rayas; for (const [a, b, e] of r.eje) if (s >= a && s < b) eje = e;
  for (const [a, b, lado, t] of r.borde) if (s >= a && s < b) { if (lado <= 0) bi = t; if (lado >= 0) bd = t; }
  return [eje, bi, bd, .12];
}
// Arcén y cuneta de una vía medida, siguiendo el terreno de verdad: metros desde el asfalto, altura, grava y nieve. Llega hasta donde la malla del terreno deja de ir hundida
const CUNETA = [[-.1, -.012, 1, 0], [.25, -.01, .96, .02], [.5, 0, .92, .04], [.75, 0, .88, .08], [1, 0, .78, .25], [1.5, 0, .6, .62], [2, 0, .42, .58], [2.5, 0, .25, .5], [3, 0, .15, .32], [4, 0, 0, .1], [5, 0, 0, 0], [5.9, -.7, 0, 0]], ARCEN = [[3.3, -.012, 1, 0], [4.1, -.05, 1, .05], [5.2, -.12, .45, .62], [6.1, -.16, .1, .5], [7, -.7, 0, .1]]; // lo último, altura del montón de nieve
export function crearVias(mundo, grupo, matSuelo, ruido) {
  const material = (medida) => calzada(gastar(new THREE.MeshStandardMaterial({ map: colorAsfalto(), roughness: 1, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ruido, medida)), normal = material(false), medida = mundo.medida && material(true);
  normal.customProgramCacheKey = () => 'calzada sin medir'; if (medida) medida.customProgramCacheKey = () => 'calzada medida';
  for (const v of mundo.vias) {
    const mat = v.medido ? medida : normal, perf = v.medido ? CUNETA : ARCEN, C = perf.length, trazo = [], tinta = [];
    const TR = 60 * v.cada, ini = v.ramal ? 1 : 0, hunde = v.ramal * .012, capas = v.ramal ? mundo.calles.flatMap(K => K.D.pintura.filter(([t]) => t === 'asfalto').map(([, pts]) => pts)) : []; // cada ramal, un pelo por debajo de la carretera de la que sale, y algo más bajo la capa de un cruce repintado (calle.js, pintura)
    for (let a = ini; a < v.n - 1; a += TR) {
      const b = Math.min(v.n - 1, a + TR), p = [], u = [], n = [], idx = [], q = {}; let desde = a; trazo.length = tinta.length = 0;
      for (let i = a; i <= b; i++) {
        const s = i * v.paso, A = v.medio[i], ry = v.medido && rayasEn(v, s);
        const c = v.caida, g = c ? (v.y[Math.min(v.n - 1, i + 1)] - v.y[Math.max(0, i - 1)]) / (2 * v.paso) : 0;
        for (const [lat, baja, uu] of [[-A - .12, -.12, -.01], [-A, .02, .0], [0, c ? .02 : .05, .5], [A, .02, 1], [A + .12, -.12, 1.01]]) {
          if (ry) { trazo.push(lat, s, A, s < v.rayas.claro ? 0 : 1); tinta.push(...ry); }
          mundo.punto(v, s, lat, q); if (ini && i === ini) { q.x -= q.tx * 7; q.z -= q.tz * 7; q.y = Math.min(q.y, mundo.altura(q.x, q.z)); } // el ramal arranca metido bajo la principal
          p.push(q.x, q.y + baja - hunde - capas.reduce((a, pts) => Math.max(a, Math.min(.09, (metido(pts, q.x, q.z) - 1) * .05)), 0), q.z); u.push(uu, s / 12); if (!c) n.push(0, 1, 0); else { const w = lat < 0 ? c[0][i] : lat > 0 ? c[1][i] : (c[0][i] + c[1][i]) / 2, a = q.tz * w - q.tx * g, e = -q.tx * w - q.tz * g, l = Math.hypot(a, 1, e); n.push(a / l, 1 / l, e / l); } // la luz nota la cuesta y el peralte
        }
        if (i < b) { const k = (i - a) * 5; for (let c = 0; c < 4; c++) idx.push(k + c, k + c + 1, k + c + 5, k + c + 1, k + c + 6, k + c + 5); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx);
      if (v.medido) { g.setAttribute('trazo', new THREE.Float32BufferAttribute(trazo, 4)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(tinta, 4)); }
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; if (movil) m.userData.hasta = 1200; grupo.add(m); const A = { p: [], n: [], v: [], i: [], t: [] }; // los arcenes de los dos lados, en una sola malla
      for (const l of [-1, 1]) { // arcén de tierra con el mismo material que el terreno
        if (ini && a === ini) { let k = a; while (k < b && Math.min(...mundo.cerca(v.x[k], v.z[k], 30).filter(p => p.v !== v).map(p => p.d), 99) < 11) k++; desde = k; } else desde = a;
        const ap = [], an = [], av = [], ai = [], at = [];
        for (let i = desde; i <= b; i++) { const aire = enPuente(v, i * v.paso), boca = mundo.punto(v, i * v.paso, l * (v.medio[i] + 1.6), q) && mundo.cerca(q.x, q.z, 6).some(p => p.v.ramal > v.ramal && p.d < p.m + .6) ? .3 : 0; // donde sale un ramal, el arcén se hunde
          const s = i * v.paso, monton = aire || boca || enPueblo(mundo, v, s) ? 0 : .8 + .45 * Math.sin(s * .37 + l) * Math.sin(s * .113 + l * 2) + .25 * Math.sin(s * 1.3 + l * 5);
          const acera = v.medido && aire && mundo.punto(v, s, l * (v.medio[i] + .7), q) && enCalle(mundo, q.x, q.z) === 2, cruce = v.medido && !aire && mundo.punto(v, s, l * (v.medio[i] - .15), q) && enCalle(mundo, q.x, q.z) === 2; // el asfalto de un cruce sigue por debajo de la calzada: ahí no hay arcén
          if (v.medido) for (const [oo, y, gr, nv] of perf) { // cada punto a la altura del terreno; hundido si le toca un suelo pavimentado u otra carretera
            const pega = aire ? tablero(v, i) - .1 : 99, o = Math.min(v.medio[i] + oo, pega); mundo.punto(v, s, l * o, q); const x = q.x, z = q.z, h = oo < 0 || o === pega ? q.y : mundo.altura(x, z);
            const suelo = !aire && margenEn(mundo, v, s, l)?.suelo;
            ap.push(x, h + y - (oo > 0 && mundo.cerca(x, z, 6).some(p => p.v !== v && p.d < p.m + .4) ? .3 : cruce && oo >= 0 || oo > .3 && (acera || enCalle(mundo, x, z) === 2) ? .25 : 0), z); an.push(0, 1, 0); av.push(suelo ? suelo[av.length % C] : gr); at.push(nv * monton, 0, 0);
          } else for (const [oo, y, gr, nv] of perf) { const o = aire ? Math.min(oo, tablero(v, i) - .1) : oo; mundo.punto(v, i * v.paso, l * o, q); ap.push(q.x, q.y + y - hunde - (oo > 4 ? boca : 0), q.z); an.push(0, 1, 0); av.push(gr); at.push(nv * monton, 0, 0); }
          if (i < b) { const k = (i - desde) * C; for (let c = 0; c < C - 1; c++) l > 0 ? ai.push(k + c, k + c + 1, k + c + C, k + c + 1, k + c + C + 1, k + c + C) : ai.push(k + c, k + c + C, k + c + 1, k + c + 1, k + c + C, k + c + C + 1); } }
        for (let i = desde; i <= b; i++) { mundo.punto(v, i * v.paso, 0, q); const f = i - desde, F = b - desde; // inclinación del montón a lo ancho y a lo largo
          for (let c = 0; c < C; c++) { const h = (j, e) => at[(Math.min(F, Math.max(0, j)) * C + Math.min(C - 1, Math.max(0, e))) * 3], w = -(h(f, c + 1) - h(f, c - 1)) / 2 * l, t = -(h(f + 1, c) - h(f - 1, c)) / (2 * v.paso), k = (f * C + c) * 3; at[k + 1] = -q.tz * w + q.tx * t; at[k + 2] = q.tx * w + q.tz * t; } }
        const base = A.v.length; for (const [k, q] of [['p', ap], ['n', an], ['v', av], ['t', at]]) for (const x of q) A[k].push(x); for (const x of ai) A.i.push(x + base);
      }
      const ag = new THREE.BufferGeometry(); ag.setAttribute('talud', new THREE.Float32BufferAttribute(A.t, 3)); ag.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); ag.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); ag.setAttribute('via', new THREE.Float32BufferAttribute(A.v, 1)); ag.setIndex(A.i); if (v.medido) ag.computeVertexNormals();
      const am = new THREE.Mesh(ag, matSuelo); am.receiveShadow = true; am.userData.hasta = 1000; grupo.add(am);
    }
  }
  quitamiedos(mundo, grupo); balizas(mundo, grupo); puentes(mundo, grupo);
}

function quitamiedos(mundo, grupo) {
  const acero = new THREE.MeshStandardMaterial({ color: 0xb9bec2, metalness: .75, roughness: .42, side: THREE.DoubleSide }), postes = [];
  for (const v of mundo.vias) {
    v.rail = { '-1': new Uint8Array(v.n), '1': new Uint8Array(v.n) };
    for (const l of [-1, 1]) {
      const r = v.rail[l], q = {}, K = v.cada;
      for (let i = 3 * K; i < v.n - 3 * K; i++) {
        const s = i * v.paso; mundo.punto(v, s, l * 17, q); const cae = mundo.punto(v, s).y - mundo.altura(q.x, q.z);
        const fuera = -l * v.curva[i]; // curva que echa el coche hacia este lado
        if (margenEn(mundo, v, s, l) ? mundo.margen.railes.some(([a, b, k]) => k === l && s >= a && s <= b) : cae > (fuera > .008 ? 3.2 : 5)) r[i] = 1; // donde se ha mirado, solo los que existen
        mundo.punto(v, s, l * 9, q); for (const p of mundo.cerca(q.x, q.z, 9)) if (p.v !== v || Math.abs(p.s - s) > 30) r[i] = 2; // cruce u horquilla: sin barrera
      }
      for (const [a, b] of v.puentes) r.fill(1, Math.max(0, Math.floor((a - 12) / v.paso)), Math.ceil((b + 12) / v.paso));
      if (mundo.margen && v.ref === mundo.margen.ref) for (const [a, b, k] of mundo.margen.cortes) if (k === l) r.fill(2, Math.round(a / v.paso), Math.round(b / v.paso)); // donde la del puente acaba antes
      const lista = Array.from(r); // rellena huecos y quita tramos sueltos
      for (let i = 0; i < v.n; i++) { let c = 0; for (let k = -6 * K; k <= 6 * K; k++) c += lista[i + k] === 1; r[i] = lista[i] !== 2 && c >= 6 * K ? 1 : 0; }
      let i = 0; while (i < v.n) {
        if (!r[i]) { i++; continue; } let j = i; while (j < v.n && r[j]) j++;
        if (j - i < 7 * K) { r.fill(0, i, j); i = j; continue; }
        const p = [], idx = [], perf = [[0, .78], [.07, .7], [0, .62], [.07, .53], [0, .45]];
        for (let k = i; k < j; k++) {
          const punta = k === i || k === j - 1 ? -.55 : 0;
          for (const [o, y] of perf) { mundo.punto(v, k * v.paso, l * (riel(v, k) - o), q); p.push(q.x, q.y + y + punta, q.z); }
          if (k < j - 1) { const b = (k - i) * 5; for (let c = 0; c < 4; c++) idx.push(b + c, b + c + 1, b + c + 5, b + c + 1, b + c + 6, b + c + 5); }
          if ((k - i) % K === 0) { mundo.punto(v, k * v.paso, l * (riel(v, k) + .08), q); postes.push(q.x, q.y + punta, q.z); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, acero); m.castShadow = true; m.userData.hasta = 1200; grupo.add(m); i = j;
      }
    }
  }
  instancias(grupo, new THREE.BoxGeometry(.1, 1.3, .1).translate(0, .1, 0), acero, postes);
}
// Tablero de hormigón con estribos y pilas de piedra
function puentes(mundo, grupo) {
  const horm = new THREE.MeshStandardMaterial({ color: 0xa8a497, roughness: .95, envMapIntensity: .4, side: THREE.DoubleSide }), sill = new THREE.MeshStandardMaterial({ ...piedra(), roughness: 1, envMapIntensity: .4 }), q = {};
  for (const v of mundo.vias) for (const [a, b] of v.puentes) {
    const p = [], idx = [], n = Math.ceil((b - a) / 2);
    for (let i = 0; i <= n; i++) { const T = tablero(v, Math.round((a + b) / 2 / v.paso)); for (const [lat, y] of [[-T, -.06], [-T, -.95], [T, -.95], [T, -.06]]) { mundo.punto(v, a + (b - a) * i / n, lat, q); p.push(q.x, q.y + y, q.z); }
      if (i) { const k = i * 4; for (let c = 0; c < 3; c++) idx.push(k + c - 4, k + c - 3, k + c, k + c - 3, k + c + 1, k + c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); const gs = g.toNonIndexed(); gs.computeVertexNormals();
    const t = new THREE.Mesh(gs, horm); t.castShadow = t.receiveShadow = true; grupo.add(t);
    for (const [f, grueso, ancho] of [[0, 2.4, 1], [.36, 1, .77], [.64, 1, .77], [1, 2.4, 1]].map(([f, g, k]) => [f, g, k * (2 * tablero(v, Math.round(a / v.paso)) + .4)])) {
      mundo.punto(v, a + (b - a) * f, 0, q); const pie = Math.min(mundo.relieve(q.x, q.z), q.y - 2) - 1.5, alto = q.y - (f % 1 ? .9 : .12) - pie;
      const c = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, grueso), sill); c.position.set(q.x, pie + alto / 2, q.z); c.rotation.y = Math.atan2(q.tx, q.tz); c.castShadow = c.receiveShadow = true; grupo.add(c);
    }
  }
}
export function instancias(grupo, g, m, l, giros) {
  if (!l.length) return; const o = new THREE.InstancedMesh(g, m, l.length / 3), M = new THREE.Matrix4();
  for (let i = 0; i < l.length / 3; i++) { M.makeRotationY(giros ? giros[i] : 0); M.setPosition(l[i * 3], l[i * 3 + 1], l[i * 3 + 2]); o.setMatrixAt(i, M); }
  o.computeBoundingSphere(); grupo.add(o); return o;
}

export const cartel = (w, h, pinta) => { const t = textura(lienzo(w, h, pinta), { repetir: false }); return new THREE.MeshStandardMaterial({ map: t, roughness: .5, envMapIntensity: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }); };
function balizas(mundo, grupo) {
  const hitos = [], gh = [], chev = [], gc = [], q = {};
  for (const v of mundo.vias) for (let s = 20; s < v.largo; s += 20) {
    if (enPueblo(mundo, v, s) || margenEn(mundo, v, s, 1)) continue; // en el pueblo no hay hitos ni paneles, y donde se ha mirado, los que haya van anotados
    for (const l of [-1, 1]) {
      const A = mundo.semi(v, s); mundo.punto(v, s, l * (A + .65), q); if (v.medido && enCalle(mundo, q.x, q.z) === 2) mundo.punto(v, s, l * (A + 2), q); // por fuera del arcén de hormigón
      const k = v.curva[Math.round(s / v.paso)] || 0;
      if (s % 40 === 0 && !v.rail[l][Math.round(s / v.paso)]) { hitos.push(q.x, mundo.altura(q.x, q.z), q.z); gh.push(Math.atan2(q.tx, q.tz)); }
      if (Math.abs(k) > .022 && Math.sign(k) === -l) { // panel direccional por fuera de la curva, mirando al que llega
        mundo.punto(v, s, l * (A + 1.6), q); chev.push(q.x, mundo.altura(q.x, q.z), q.z); gc.push(Math.atan2(-q.tx, -q.tz) + l * -.5 + (l > 0 ? 0 : 0));
      }
    }
  }
  const mHito = cartel(32, 128, (g) => { g.fillStyle = '#f1f0ea'; g.fillRect(0, 0, 32, 128); g.fillStyle = '#18191b'; g.fillRect(0, 14, 32, 34); g.fillStyle = '#ffb21e'; g.fillRect(9, 18, 14, 26); });
  instancias(grupo, new THREE.BoxGeometry(.12, 1, .05).translate(0, .45, 0), mHito, hitos, gh);
  // el galón apunta al interior: uno para cada sentido de giro
  for (const signo of [-1, 1]) {
    const m = cartel(128, 128, (g) => { g.fillStyle = '#1550a5'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 26; g.lineJoin = 'miter'; g.beginPath(); const x = signo > 0 ? 44 : 84, d = signo * 40; g.moveTo(x, 8); g.lineTo(x + d, 64); g.lineTo(x, 120); g.stroke(); });
    const l = [], r = []; for (let i = 0; i < gc.length; i++) { const lado = ladoDe(mundo, chev[i * 3], chev[i * 3 + 2]); if (lado === -signo) { l.push(chev[i * 3], chev[i * 3 + 1], chev[i * 3 + 2]); r.push(gc[i]); } }
    const caja = new THREE.BoxGeometry(.75, .75, .04).translate(0, 1.15, 0), pie = new THREE.BoxGeometry(.07, 1.3, .03).translate(0, .3, -.03);
    instancias(grupo, mergeGeometries([caja, pie]), m, l, r);
  }
}
function ladoDe(m, x, z) { let b = null; for (const p of m.cerca(x, z, 12)) if (!b || p.d < b.d) b = p; return b ? Math.sign(b.lat) : 1; }

// Arco de salida o meta sobre la calzada
export function arco(mundo, v, s, texto) {
  const g = new THREE.Group(), p = mundo.punto(v, s), hierro = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: .5, metalness: .4 });
  for (const x of [-4.7, 4.7]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.22, 5.6, .22), hierro); m.position.set(x, 2.6, 0); m.castShadow = true; g.add(m); }
  const tela = cartel(1024, 128, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.fillStyle = '#15171a'; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) for (const b of [0, w - 128]) if ((i + j) % 2) c.fillRect(b + j * 32, i * 64, 32, 64); c.font = '800 84px Overpass, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, w / 2, h / 2 + 8); });
  const t = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.2, .1), tela); t.position.y = 4.9; t.castShadow = true; g.add(t);
  const raya = new THREE.Mesh(new THREE.PlaneGeometry(2 * mundo.semi(v, s) - .2, 1), new THREE.MeshStandardMaterial({ roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: textura(lienzo(256, 32, (c) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#e8e8e2' : '#1b1c1e'; c.fillRect(i * 16, j * 16, 16, 16); } }), { repetir: false }) }));
  raya.rotation.x = -Math.PI / 2; raya.position.y = .07; g.add(raya);
  g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(-p.tx, -p.tz); return g;
}
// Cartel de entrada a población
export function letrero(mundo, v, s, texto) {
  const p = mundo.punto(v, s, mundo.semi(v, s) + 1.6), g = new THREE.Group();
  const m = cartel(1024, 256, (c, w, h) => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8202c'; c.lineWidth = 18; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#15171a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let t = 112; do { c.font = `700 ${t}px Overpass, sans-serif`; t -= 4; } while (c.measureText(texto).width > w - 110); c.fillText(texto, w / 2, h / 2 + 10); });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, .7, .05), m); b.position.y = 1.9; b.castShadow = true; g.add(b);
  for (const x of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.6, .06), new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: .6, roughness: .5 })); q.position.set(x, .6, -.05); g.add(q); }
  g.position.set(p.x, mundo.altura(p.x, p.z), p.z); g.rotation.y = Math.atan2(-p.tx, -p.tz); return g;
}

export function crearPueblos(mundo, grupo) {
  const mm = perforable(new THREE.MeshStandardMaterial({ ...piedra(), roughness: 1, envMapIntensity: .4, vertexColors: true })), mt = perforable(deFoto(new THREE.MeshStandardMaterial({ ...foto('pizarra', ...LADO.pizarra), roughness: .75, envMapIntensity: .6, side: THREE.DoubleSide }), 'pizarra'));
  const bloques = new Map(), r = azar(31), q = {};
  for (const e of mundo.edificios) {
    if (e.hecha) continue; // modelado aparte, en calle.js
    const c = Math.cos(e.ang), s = Math.sin(e.ang), esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => mundo.altura(e.x + (i * e.a * c - j * e.b * s) / 2, e.z + (i * e.a * s + j * e.b * c) / 2));
    const base = Math.min(...esq) - .6, alto = Math.max(...esq) + e.alto * .92 + r() * .5, k = Math.floor(e.x / 400) * 100 + Math.floor(e.z / 400);
    let B = bloques.get(k); if (!B) bloques.set(k, B = { p: [], u: [], n: [], c: [], tp: [], tu: [], tn: [] });
    const P = (i, y, j) => [e.x + i * c - j * s, y, e.z + i * s + j * c], N = (i, y, j) => [i * c - j * s, y, i * s + j * c];
    const a = e.a / 2, b = e.b / 2, cum = b * .72, tono = .78 + r() * .4, cal = r() < .22;
    const cara = (A, C, n, largo) => { // pared entre dos esquinas
      const h = alto - base, ul = Math.max(1, Math.round(largo / 5)) / 1, vv = h / 4, q4 = [[A, 0, 0], [C, ul, 0], [C, ul, 1], [A, 0, 1]].map(([w, uu, t]) => [P(w[0], t ? alto : base, w[1]), [uu * .5, t ? vv : 0]]);
      for (const i of [0, 1, 2, 0, 2, 3]) { B.p.push(...q4[i][0]); B.u.push(...q4[i][1]); B.n.push(...N(n[0], 0, n[1])); B.c.push(...(cal ? [1.5 * tono, 1.46 * tono, 1.36 * tono] : [tono, tono * .97, tono * .92])); }
    };
    cara([-a, b], [a, b], [0, 1], e.a); cara([a, -b], [-a, -b], [0, -1], e.a); cara([a, b], [a, -b], [1, 0], e.b); cara([-a, -b], [-a, b], [-1, 0], e.b);
    for (const l of [-1, 1]) for (const [i, j, y] of [[l * a, l * b, alto], [l * a, -l * b, alto], [l * a, 0, alto + cum]]) { B.p.push(...P(i, y, j)); B.u.push((j + b) / 16, .02 + (y - alto) / 40); B.n.push(...N(l, 0, 0)); B.c.push(tono, tono * .97, tono * .92); }
    const vu = .35, A = a + vu, inc = cum / b, yv = alto - vu * inc, W = Math.hypot(b + vu, cum + vu * inc), nl = Math.hypot(1, inc);
    for (const l of [-1, 1]) { const f = [[-A * l, yv, l * (b + vu), 0, 0], [A * l, yv, l * (b + vu), 1, 0], [A * l, alto + cum + .04, 0, 1, 1], [-A * l, alto + cum + .04, 0, 0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { B.tp.push(...P(f[i][0], f[i][1], f[i][2])); B.tu.push(f[i][3] * e.a, f[i][4] * W); B.tn.push(...N(0, 1 / nl, l * inc / nl)); } }
  }
  for (const B of bloques.values()) {
    const g = new THREE.BufferGeometry(), t = new THREE.BufferGeometry(), F = (l, n) => new THREE.Float32BufferAttribute(l, n);
    g.setAttribute('position', F(B.p, 3)); g.setAttribute('uv', F(B.u, 2)); g.setAttribute('normal', F(B.n, 3)); g.setAttribute('color', F(B.c, 3));
    t.setAttribute('position', F(B.tp, 3)); t.setAttribute('uv', F(B.tu, 2)); t.setAttribute('normal', F(B.tn, 3));
    for (const m of [new THREE.Mesh(g, mm), new THREE.Mesh(t, mt)]) { m.castShadow = m.receiveShadow = true; if (movil) m.userData.hasta = 2200; grupo.add(m); }
  }
}

// Metros libres desde (x, z) en la dirección (dx, dz), hasta `d`, antes de topar con una casa o una tapia más alta que `alto`
export function despejado(mundo, x, z, dx, dz, d, alto, margen = .35) {
  for (const e of mundo.casasCerca(x, z)) {
    if ((e.objeto ? 2.2 : e.alto) < alto) continue;
    const c = Math.cos(e.ang), s = Math.sin(e.ang), ox = x - e.x, oz = z - e.z; let entra = 0, sale = d;
    for (const [o, v, m] of [[ox * c + oz * s, dx * c + dz * s, e.a / 2 + margen], [-ox * s + oz * c, -dx * s + dz * c, e.b / 2 + margen]]) {
      if (Math.abs(v) < 1e-6) { if (Math.abs(o) > m) sale = -1; continue; }
      const p = (-m - o) / v, q = (m - o) / v; entra = Math.max(entra, Math.min(p, q)); sale = Math.min(sale, Math.max(p, q));
    }
    if (entra > 0 && entra < sale) d = entra; // si ya se está dentro del margen (pegado a la pared), no cuenta
  }
  return d;
}
// Choques con quitamiedos y casas
export function chocarVia(mundo, x, z, r, golpe) {
  for (const p of mundo.cerca(x, z, 9)) {
    const l = p.lat > 0 ? 1 : -1, i = Math.min(p.v.n - 1, Math.round(p.s / p.v.paso)); if (!p.v.rail || !p.v.rail[l][i]) continue;
    const R = riel(p.v, i), h = p.d + r - R; if (p.d > 7.5) continue;
    const nx = -p.v.tz[i] * l, nz = p.v.tx[i] * l;
    if (p.d <= R + .1 && h > 0) golpe(-nx, -nz, h); else if (p.d > R + .1 && p.d - r < R + .1) golpe(nx, nz, R + .1 - p.d + r);
  }
  for (const c of mundo.calles) for (const [a, b, k] of c.palos) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz); if (d < r + k) golpe(dx / (d || 1), dz / (d || 1), r + k - d); }
  for (const e of mundo.casasCerca(x, z)) {
    const c = Math.cos(e.ang), s = Math.sin(e.ang), dx = x - e.x, dz = z - e.z, u = dx * c + dz * s, w = -dx * s + dz * c;
    const cu = Math.max(-e.a / 2, Math.min(e.a / 2, u)), cw = Math.max(-e.b / 2, Math.min(e.b / 2, w)); let nu = u - cu, nw = w - cw, d = Math.hypot(nu, nw), h;
    if (d > r) continue;
    if (d > .001) { nu /= d; nw /= d; h = r - d; } else { const pu = e.a / 2 - Math.abs(u), pw = e.b / 2 - Math.abs(w); if (pu < pw) { nu = Math.sign(u); nw = 0; h = pu + r; } else { nu = 0; nw = Math.sign(w); h = pw + r; } }
    golpe(nu * c - nw * s, nu * s + nw * c, h);
  }
}

// El mapa del suelo: lo que hay alrededor, visto desde arriba. Una imagen dice dónde se apoya algo (muros, rocas, troncos) y la otra, de qué color es el suelo y a qué altura está.
// Con la primera, el terreno junta tierra, grava y hojas al pie de las cosas; con la segunda, las cosas se manchan por abajo del color del suelo que pisan. Se rehace cada pocos metros.
import * as THREE from 'three';
import { movil } from './ligero.js';
import { nieve } from './nieve.js';

const LADO = movil ? 80 : 128, PUNTOS = movil ? 512 : 1024, PASO = 10, TOPE = 4096; // el paso cae en puntos enteros, para que al rehacerlo nada baile; metros que abarca, puntos por lado, metros que se anda sin rehacerlo y apoyos que caben
const FIN = .5 - PASO * 1.2 / LADO; // de ahí al borde se desvanece: aunque se ande el paso entero, el borde no se ve
const u = { apoyos: { value: null }, tonoSuelo: { value: null }, cuadroSuelo: { value: new THREE.Vector4(1e7, 0, 1 / LADO, 0) } }; // cuadro: centro en x y z, uno partido por el lado, y altura desde la que se mide
const MACIZOS = ['seca', 'piedra', 'ladrillo', 'sillar', 'laja', 'tapia', 'ocre', 'cemento', 'bloque', 'cal', 'arena'];

// Por dónde va un cierre (calle.js): cada tramo, con el suelo en sus dos puntas
export function tramosDe(m, v, { s0, s1, lat, n, puntos }) {
  return Array.from({ length: n }, (_, i) => {
    const a = puntos ? puntos[i] : m.anotado(v, s0 + (s1 - s0) * i / n, lat, {}), b = puntos ? puntos[i + 1] : m.anotado(v, s0 + (s1 - s0) * (i + 1) / n, lat, {});
    return { a, b, ya: m.altura(a.x, a.z), yb: m.altura(b.x, b.z), L: Math.hypot(b.x - a.x, b.z - a.z), fi: -Math.atan2(b.z - a.z, b.x - a.x) };
  });
}

export const SUELO_PARS = /* glsl */`
uniform sampler2D apoyos, tonoSuelo; uniform vec4 cuadroSuelo;
float enCuadro(vec2 p) { vec2 q = abs(p - cuadroSuelo.xy) * cuadroSuelo.z; return 1. - smoothstep(${(FIN - .1).toFixed(3)}, ${FIN.toFixed(3)}, max(q.x, q.y)); }
vec2 enMapa(vec2 p) { vec2 q = (p - cuadroSuelo.xy) * cuadroSuelo.z; return vec2(.5 + q.x, .5 - q.y); }
vec4 apoyoEn(vec2 p) { return textureLod(apoyos, enMapa(p), 0.) * enCuadro(p); } // lo pegado que está, cuánta tierra, cuánta grava y cuánta hoja
vec4 sueloEn(vec3 p) { vec4 t = textureLod(tonoSuelo, enMapa(p.xz), 0.); return vec4(t.rgb, p.y - cuadroSuelo.w - t.a); } // color, y metros por encima de él`;
export const usarSuelo = (s) => Object.assign(s.uniforms, u);

// Mancha el pie de una pared o un tronco con el suelo que tiene debajo. alto: hasta dónde sube; en lo hondo del dibujo se agarra más
export function posar(mat, alto = .4, fuerza = .8) {
  const antes = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); usarSuelo(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosa;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
        vPosa = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPosa;${SUELO_PARS}`).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { float hay = enCuadro(vPosa.xz); if (hay > 0.) {
        vec4 sl = sueloEn(vPosa); float onda = sin(vPosa.x * 7. + sin(vPosa.z * 9. + vPosa.y * 5.) * 1.7) * .5 + .5, claro = clamp(dot(diffuseColor.rgb, vec3(1.4)), 0., 1.);
        float sube = 1. - smoothstep(0., ${alto.toFixed(2)}, sl.a + (onda * .6 + claro * .5 - .45) * ${(alto * .8).toFixed(2)});
        diffuseColor.rgb = mix(diffuseColor.rgb, sl.rgb, sube * hay * ${fuerza.toFixed(2)}) * (1. - .35 * hay * exp(-max(sl.a, 0.) * 9.)); } }`);
  };
  return mat;
}

const CAJA = new THREE.Box2(), P = new THREE.Vector3();
export class Suelo {
  // arcenes: las mallas que llevan el material del terreno sin ser teselas suyas
  constructor(mundo, grupo, terreno, veg) {
    this.terreno = terreno; this.veg = veg; this.clave = ''; this.arcenes = []; grupo.traverse(o => { if (o.isMesh && o.material === terreno.mat) this.arcenes.push(o); });
    this.fijos = []; for (const K of mundo.calles) { // ax, az, bx, bz, radio, alcance, grava, hoja
      for (const c of K.cierres) if (MACIZOS.includes(c.tipo)) for (const { a, b } of tramosDe(mundo, K.v, c)) this.fijos.push([a.x, a.z, b.x, b.z, .2, 1.1, 1, .8]);
      for (const a of K.arboles) if (a.tipo !== 'zarza') this.fijos.push([a.x, a.z, a.x, a.z, .2 * a.tam, .9, 0, 1]);
    }
    this.mat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, blending: THREE.NoBlending }); // el terreno, pero solo su color, y en la opacidad la altura
    this.mat.onBeforeCompile = (s, r) => { terreno.mat.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(c / tapa, vP.y - cuadroSuelo.w);'); };
    this.mat.customProgramCacheKey = () => 'tono del suelo';
    this.esc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-LADO / 2, LADO / 2, LADO / 2, -LADO / 2, -400, 400); this.cam.up.set(0, 0, -1);
    if (!Suelo.lienzos) Suelo.lienzos = [new THREE.WebGLRenderTarget(PUNTOS, PUNTOS, { depthBuffer: false }), new THREE.WebGLRenderTarget(PUNTOS, PUNTOS, { type: THREE.HalfFloatType })];
  }
  // Un rectángulo por apoyo, con la distancia a él; donde se juntan varios manda el que más
  static get huellas() {
    if (this.h) return this.h; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const k of ['tramo', 'como']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(TOPE * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: /* glsl */`uniform vec4 cuadroSuelo; attribute vec4 tramo, como; varying vec2 vQ; varying vec4 vComo; varying float vMedio;
        void main() { vec2 d = tramo.zw - tramo.xy; float l = length(d), m = como.x + como.y; d = l > .001 ? d / l : vec2(1., 0.); vMedio = l * .5; vComo = como; vQ = position.xy * vec2(vMedio + m, m);
          vec2 p = (tramo.xy + tramo.zw) * .5 + d * vQ.x + vec2(-d.y, d.x) * vQ.y, q = (p - cuadroSuelo.xy) * cuadroSuelo.z * 2.; gl_Position = vec4(q.x, -q.y, 0., 1.); }`,
      fragmentShader: /* glsl */`varying vec2 vQ; varying vec4 vComo; varying float vMedio;
        void main() { float d = length(vec2(max(abs(vQ.x) - vMedio, 0.), vQ.y)) - vComo.x, k = clamp(1. - d / vComo.y, 0., 1.); gl_FragColor = vec4(1. - smoothstep(0., .42, d), k, k * vComo.z, k * vComo.w); }` });
    const o = new THREE.Mesh(g, mat); o.frustumCulled = false; const esc = new THREE.Scene(); esc.add(o); return this.h = { g, esc };
  }
  #apuntar(x, z) {
    const { g } = Suelo.huellas, T = g.attributes.tramo.array, C = g.attributes.como.array, M = LADO / 2 + 2; let n = 0;
    const pon = (ax, az, bx, bz, r, al, gr, ho) => { if (n >= TOPE || Math.max(ax, bx) < x - M || Math.min(ax, bx) > x + M || Math.max(az, bz) < z - M || Math.min(az, bz) > z + M) return; T.set([ax, az, bx, bz], n * 4); C.set([r, al, gr, ho], n * 4); n++; };
    for (const f of this.fijos) pon(...f);
    this.veg.apoyos(x, z, M, (ax, az, tam, roca) => roca ? pon(ax, az, ax, az, .88 * tam, .45 + .45 * tam, .8, .4) : pon(ax, az, ax, az, .2 * tam, .55 + .5 * tam, 0, 1));
    g.instanceCount = n; for (const k of ['tramo', 'como']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } return n;
  }
  actualizar(gl, p) {
    const { terreno, veg } = this, x = Math.round(p.x / PASO) * PASO, z = Math.round(p.z / PASO) * PASO, clave = [x, z, terreno.hechas, veg.puestas, nieve.value].join(); if (clave === this.clave && Suelo.de === this) return; this.clave = clave; Suelo.de = this;
    const y = Math.round(p.y), [apoyos, tono] = Suelo.lienzos, { cam, esc } = this; u.cuadroSuelo.value.set(x, z, 1 / LADO, y); this.n = this.#apuntar(x, z);
    cam.position.set(x, y + 4, z); cam.lookAt(x, y, z); cam.updateMatrixWorld(); CAJA.min.set(x - LADO / 2, z - LADO / 2); CAJA.max.set(x + LADO / 2, z + LADO / 2);
    esc.clear(); for (const o of [...terreno.visibles.map(o => o.malla), ...this.arcenes]) { const b = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); P.copy(b.center).applyMatrix4(o.matrixWorld); if (Math.abs(P.x - x) > LADO / 2 + b.radius || Math.abs(P.z - z) > LADO / 2 + b.radius) continue; const c = new THREE.Mesh(o.geometry, this.mat); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); esc.add(c); }
    const antes = gl.getRenderTarget(), color = gl.getClearColor(new THREE.Color()), alfa = gl.getClearAlpha(), auto = gl.autoClear; gl.autoClear = true; gl.setClearColor(0, 0);
    u.apoyos.value = u.tonoSuelo.value = null; gl.setRenderTarget(apoyos); gl.render(Suelo.huellas.esc, cam); u.apoyos.value = apoyos.texture; // el color del suelo ya lleva la tierra del pie
    gl.setRenderTarget(tono); gl.render(esc, cam); u.tonoSuelo.value = tono.texture;
    gl.setRenderTarget(antes); gl.setClearColor(color, alfa); gl.autoClear = auto;
  }
}

// Vista de maqueta: cámara de teleobjetivo y un desenfoque suave de miniatura.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PaseContacto } from './contacto.js';
import { PaseEstela } from './estela.js';
import { PaseResplandor } from './resplandor.js';
import { PaseHaz } from './efectos.js';
import { PaseRayos } from './rayos.js';
import { PaseSuave, fase } from './suave.js';
import { PaseExposicion } from './exposicion.js';
import { nieve } from './nieve.js';
import { ocaso } from './cielo.js';

export const VISTAS = [
  { nombre: 'De cerca', dist: 42, alza: .52, fov: 24 },
  { nombre: 'Maqueta', dist: 84, alza: .66, fov: 24 },
  { nombre: 'Desde lejos', dist: 170, alza: .74, fov: 24 },
];
const HOLGURA = .65; // la cámara se queda quieta mientras el coche gira hasta este ángulo (rad): así se ve girar
const LADEO = 1.0; // la cámara mira desde la derecha y algo por detrás: el coche avanza hacia la derecha. Entre casas altas, desde la izquierda
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Lo que tape el coche se disuelve en un círculo a su alrededor (xy y radio en píxeles, w = profundidad)
export const agujero = { value: new THREE.Vector4(0, 0, 0, 0) };
let clave = 0;
export function perforable(mat) {
  const antes = mat.onBeforeCompile, k = 'perforable' + clave++;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); s.uniforms.agujero = agujero; s.uniforms.fase = fase;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 agujero; uniform float fase;')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        if (agujero.z > 0. && gl_FragCoord.z < agujero.w) {
          float lejosDe = length(gl_FragCoord.xy - agujero.xy) / agujero.z;
          if (lejosDe < .65 + .35 * fract(fase + 52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))))) discard;
        }`);
  };
  mat.customProgramCacheKey = () => k;
  return mat;
}

// Deja que un objeto se vuelva transparente, con el mismo tramado. Devuelve cuánto se ve, de 0 a 1
export function desvanecible(raiz) {
  const presencia = { value: 1 }, vistos = new Set();
  raiz.traverse((o) => {
    const mat = o.material; if (!mat || vistos.has(mat)) return; vistos.add(mat); const antes = mat.onBeforeCompile, k = mat.customProgramCacheKey() + '|desvanecible';
    mat.onBeforeCompile = (s, r) => {
      antes.call(mat, s, r); s.uniforms.presencia = presencia; s.uniforms.fase = fase;
      s.fragmentShader = 'uniform float presencia, fase;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        if (presencia < 1. && presencia <= fract(fase + 52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))))) discard;`);
    };
    mat.customProgramCacheKey = () => k; mat.needsUpdate = true;
  });
  return presencia;
}

// Color: los verdes chillones se acercan al oliva, para que el coche y las señales manden; el amarillo de la hierba seca y el de la vía no cambian
const COLOR = /* glsl */`{ float l = dot(c, vec3(.2126, .7152, .0722)), verde = smoothstep(.04, .42, (c.g - max(c.r, c.b)) / max(c.g, 1e-3));
  c = mix(c, vec3(1.08, 1., .62) * l, verde * .42); c *= mix(.90, 1.03, smoothstep(.0, .30, l)); }`;
// Con nieve, tarde de invierno: sombras azules, luces doradas, más contraste y algo menos de color
const FRIO = /* glsl */`{ float l = dot(c, vec3(.2126, .7152, .0722)); c *= mix(vec3(.90, .98, 1.10), vec3(1.), smoothstep(.0, .42, l)) * mix(vec3(1.), vec3(1.07, 1.01, .91), smoothstep(.30, .95, l));
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .86); c = .30 * pow(max(c, 0.) / .30, vec3(1.16)); c *= 1.12 * (1. - .55 * borde); }`;
// Al atardecer, sombras frías y luces cálidas; las hojas a contraluz van al oliva en vez de al amarillo limón
const CALIDO = /* glsl */`{ float l = dot(c, vec3(.2126, .7152, .0722)), hoja = smoothstep(.10, .60, (c.g - c.b) / max(c.g, 1e-3)) * smoothstep(-.22, .02, (c.g - c.r) / max(c.g, 1e-3));
  c = mix(c, vec3(1.14, .98, .60) * l, hoja * .50); c *= mix(vec3(.93, .99, 1.09), vec3(1.05, 1., .93), smoothstep(.02, .50, l)); c = .26 * pow(max(c, 0.) / .26, vec3(1.07)); c *= 1.16 * (1. - .34 * borde); }`;
// Color de cine, encima de lo anterior: sombras algo frías, luces cálidas, más contraste y la paja menos amarilla. Con nieve y al atardecer, que ya traen lo suyo, va a menos de la mitad
const CINE = /* glsl */`{ float l = dot(c, vec3(.2126, .7152, .0722)), cuanto = nieve > .5 || ocaso > .5 ? .45 : 1.; c *= mix(vec3(1.), mix(vec3(.90, .99, 1.12), vec3(1.05, 1., .93), smoothstep(.03, .55, l)), cuanto);
  c = .24 * pow(max(c, 0.) / .24, vec3(1. + .20 * cuanto)); l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, mix(.90, 1., smoothstep(.0, .18, l)));
  c = mix(c, vec3(l), .22 * cuanto * smoothstep(.15, .55, (min(c.r, c.g) - c.b) / max(max(c.r, c.g), 1e-3))); }`;
const desenfoque = (dx, dy, extra = '', final = false) => // final: sale ya a la pantalla, con su curva de tonos, y se ahorra la última pasada
  ({
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2() }, centro: { value: .5 }, fuerza: { value: 0 }, brillo: { value: null }, derrame: { value: 0 }, nieve: { value: 0 }, ocaso: { value: 0 }, exposicion: { value: null } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse, brillo, exposicion; uniform vec2 px; uniform float centro, fuerza, derrame, nieve, ocaso;
    void main(){ float k = fuerza * smoothstep(.22, .7, abs(u.y - centro)); vec3 c = vec3(0.); float s = 0.;
      if (k <= 0.) { c = min(texture2D(tDiffuse, u).rgb, vec3(8.)); s = 1.; } // zona nítida: basta una lectura
      else for (int i = -4; i <= 4; i++) { float x = float(i), w = exp(-x * x * .14); c += min(texture2D(tDiffuse, u + vec2(${dx}., ${dy}.) * px * x * k).rgb, vec3(8.)) * w; s += w; }
      c /= s; ${extra} gl_FragColor = vec4(c, 1.);${final ? '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n' : ''} }`,
});

export class Maqueta {
  constructor(gl, esc, cam, mundo, simple) {
    Object.assign(this, { gl, esc, cam, m: mundo, simple });
    this.rivales = []; // las matrices de los demás coches que se ven
    this.foco = new THREE.Vector3(); this.reinicia = true; this.arrastre = { giro: 0, alza: 0, activo: false };
    this.comp = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }));
    this.comp.addPass(new RenderPass(esc, cam));
    if (!simple) this.comp.addPass(this.contacto = new PaseContacto(cam)); // en el móvil no hay sombra de contacto, estela ni resplandor
    if (!simple) this.comp.addPass(this.haz = new PaseHaz(cam, this.contacto.rt.texture)); // solo con nieve
    if (!simple) this.comp.addPass(this.rayos = new PaseRayos(cam, this.contacto.rt.texture)); // solo al atardecer
    this.comp.addPass(this.suave = new PaseSuave(cam, simple)); // después de lo que depende de la distancia y antes de emborronar por el movimiento
    this.comp.addPass(this.exposicion = new PaseExposicion()); // con la imagen ya sin temblor
    if (!simple) this.comp.addPass(this.estela = new PaseEstela(cam, this.contacto.rt.texture));
    if (!simple) this.comp.addPass(this.resplandor = new PaseResplandor());
    this.h = new ShaderPass(desenfoque(1, 0));
    this.v = new ShaderPass(desenfoque(0, 1, `c += texture2D(brillo, u).rgb * derrame; c *= texelFetch(exposicion, ivec2(0), 0).r; float borde = pow(length((u - .5) * vec2(1., .85)), 2.6); if (nieve > .5) ${FRIO} else if (ocaso > .5) ${CALIDO} else { ${COLOR} c *= vec3(1.29, 1.23, 1.10) * (1. - .22 * borde); } ${CINE}`, simple)); this.v.uniforms.nieve = nieve; this.v.uniforms.ocaso = ocaso; this.v.uniforms.exposicion = this.exposicion.valor;
    if (!simple) { this.v.uniforms.brillo.value = this.resplandor.textura; this.v.uniforms.derrame.value = .4; }
    this.comp.addPass(this.h); this.comp.addPass(this.v); if (!simple) this.comp.addPass(new OutputPass());
    this.#raton(gl.domElement);
  }
  #raton(el) { // arrastrar gira la vista
    let x, y, dedo = null; const a = this.arrastre; // solo cuenta el primer dedo
    el.addEventListener('pointerdown', (e) => { if (a.activo) return; a.activo = true; dedo = e.pointerId; x = e.clientX; y = e.clientY; try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener('pointermove', (e) => { if (!a.activo || e.pointerId !== dedo) return; a.giro -= (e.clientX - x) * .006; a.alza = Math.min(.6, Math.max(-.35, a.alza + (e.clientY - y) * .004)); x = e.clientX; y = e.clientY; });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (e.pointerId === dedo) { a.activo = false; dedo = null; } });
  }
  // Al soltar, la vista vuelve sola a su sitio; con el coche parado se queda donde la dejes
  recoger(dt, v) { const a = this.arrastre, k = Math.exp(-dt * .5); if (!a.activo && v > 3) { a.giro = ang(a.giro) * k; a.alza *= k; } }
  medir(w, h, pr) { this.comp.setPixelRatio(pr); this.comp.setSize(w, h); for (const p of [this.h, this.v]) p.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr)); this.alto = h * pr; this.ancho = w * pr; }

  // Coloca la cámara y el corte. `s` es el punto de la vía por el que va el coche.
  encuadrar(dt, vista, fis, via, s) {
    const { m, cam, foco, arrastre } = this, V = VISTAS[vista], a = m.punto(via, s - 25), b = m.punto(via, s + 85), v = Math.max(0, fis.velocidad), ya = this.reinicia;
    const quiere = Math.atan2(-(b.x - a.x), -(b.z - a.z)) + LADEO * (m.calles.some(({ v, D: { camaraIzquierda: c } }) => v === via && c && s >= c[0] && s < c[1]) ? -1 : 1), k = (r) => ya ? 1 : 1 - Math.exp(-dt * r);
    if (ya) { this.rumbo = quiere; this.alza = V.alza; this.dist = V.dist; arrastre.giro = arrastre.alza = 0; }
    const tope = .5 * dt, e = ang(quiere - this.rumbo), sobra = Math.sign(e) * Math.max(0, Math.abs(e) - HOLGURA);
    this.rumbo += ya ? 0 : Math.max(-tope, Math.min(tope, sobra * k(1.4)));
    this.recoger(dt, v);
    // vista adelantada: a más velocidad, más carretera por delante
    const p = m.punto(via, s + Math.min(V.dist * .3, v * .85)); const t = k(3);
    foco.x += ((fis.x * .35 + p.x * .65) - foco.x) * t; foco.z += ((fis.z * .35 + p.z * .65) - foco.z) * t; foco.y += (fis.y * .5 + p.y * .5 + .5 - foco.y) * t;
    this.dist += (V.dist * (1 + v * .003) - this.dist) * k(2.5);
    const r = this.rumbo + arrastre.giro, nx = -Math.sin(r), nz = -Math.cos(r);
    let alza = V.alza + arrastre.alza; // si una ladera tapa el coche, la cámara sube
    for (let d = 4; d < V.dist * .8; d += 5) alza = Math.max(alza, Math.min(1.35, Math.atan2(m.altura(fis.x - nx * d, fis.z - nz * d) + 1 - fis.y, d) + .12));
    this.alza += (alza - this.alza) * k(3);
    const h = Math.cos(this.alza) * this.dist;
    cam.position.set(foco.x - nx * h, foco.y + Math.sin(this.alza) * this.dist, foco.z - nz * h); cam.up.set(0, 1, 0); cam.lookAt(foco); cam.fov = V.fov * Math.max(1, Math.min(1.7, 1.25 / cam.aspect)); cam.near = 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const c = this.pantalla(fis); agujero.value.set((c.x * .5 + .5) * this.ancho, (c.y * .5 + .5) * this.alto, this.alto * 3.4 / (this.dist * Math.tan(cam.fov * Math.PI / 360)) * .5, c.z * .5 + .5 - 1e-5);
    this.h.uniforms.fuerza.value = this.v.uniforms.fuerza.value = this.simple ? 0 : this.alto / 720 * .8; this.h.uniforms.centro.value = this.v.uniforms.centro.value = c.y * .5 + .5;
    this.reinicia = false;
  }
  // Las vistas desde el coche no llevan corte ni desenfoque
  quitar() { agujero.value.z = 0; this.h.uniforms.fuerza.value = this.v.uniforms.fuerza.value = 0; this.reinicia = true; this.cam.near = .25; }
  pantalla(f, alto = .6) { return (this.q ||= new THREE.Vector3()).set(f.x, f.y + alto, f.z).project(this.cam); }
  // Compila los materiales de la escena sin parar el juego. Three guarda un programa distinto según se pinte en la pantalla o en un búfer: hay que pedirlos para el búfer, que es donde se dibuja
  precompilar() { const { gl, esc, cam, comp } = this; gl.setRenderTarget(comp.readBuffer); try { return gl.compileAsync(esc, cam); } finally { gl.setRenderTarget(null); } }
  // coche: su matriz en las vistas desde dentro o desde atrás, donde el paisaje deja estela; en la maqueta, nada
  // faros: la matriz del coche en cualquier vista, para los haces de luz y para seguirlo de un fotograma a otro
  dibujar(dt, coche = null, faros = null) { this.estela?.preparar(dt, coche, this.rivales); this.haz?.preparar(faros); if (this.rayos?.fuerza) { const p = this.cam.position; this.rayos.preparar(agujero.value.z > 0 ? this.foco.y : this.m.altura(p.x, p.z)); } else if (this.rayos) this.rayos.enabled = false; this.h.enabled = this.h.uniforms.fuerza.value > 0; this.suave.enabled = !!faros; if (!faros) { this.exposicion.preparar(dt, true); this.comp.render(); return; } this.suave.preparar(faros, this.rivales); this.exposicion.preparar(dt, this.suave.corte); try { this.comp.render(); } finally { this.suave.soltar(); } } // la pasada vertical queda siempre: también da el color
}

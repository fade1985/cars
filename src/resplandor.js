// Resplandor: lo que brilla más que el blanco (sol, pilotos, reflejos) derrama algo de luz alrededor.
// Se calcula a un cuarto de resolución y se va ensanchando por niveles; el resultado lo suma la última pasada de color.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const NIVELES = 4, UMBRAL = 1.1;
const vertexShader = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pase = (fragmentShader, mas) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader, fragmentShader: 'varying vec2 u; uniform sampler2D imagen; uniform vec2 px;\n' + fragmentShader, uniforms: { imagen: { value: null }, px: { value: new THREE.Vector2() } }, ...mas });

export class PaseResplandor extends Pass {
  constructor() {
    super(); this.needsSwap = false;
    this.rts = Array.from({ length: NIVELES }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })); this.textura = this.rts[0].texture;
    // cada muestra pesa menos cuanto más brilla: así un destello de un solo píxel no parpadea
    this.claro = pase(/* glsl */`void main(){ vec3 s = vec3(0.); float k = 0.;
      for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); vec3 c = min(texture2D(imagen, u + d * px).rgb, vec3(12.)); float m = max(c.r, max(c.g, c.b)), w = 1. / (1. + m); s += c * max(0., m - ${UMBRAL.toFixed(2)}) / max(m, 1e-4) * w; k += w; }
      gl_FragColor = vec4(s / k, 1.); }`);
    this.baja = pase('void main(){ gl_FragColor = vec4((texture2D(imagen, u - px).rgb + texture2D(imagen, u + px).rgb + texture2D(imagen, u + vec2(px.x, -px.y)).rgb + texture2D(imagen, u + vec2(-px.x, px.y)).rgb) * .25, 1.); }');
    this.sube = pase('void main(){ vec3 s = vec3(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture2D(imagen, u + vec2(float(i), float(j)) * px).rgb * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.); gl_FragColor = vec4(s / 16. * .85, 1.); }', { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.lienzo = new FullScreenQuad(this.claro);
  }
  setSize(w, h) { this.rts.forEach((r, i) => r.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2)))); this.w = w; this.h = h; }
  #pinta(gl, mat, tex, x, y, a) { mat.uniforms.imagen.value = tex; mat.uniforms.px.value.set(x, y); this.lienzo.material = mat; gl.setRenderTarget(a); this.lienzo.render(gl); }
  render(gl, _, origen) {
    const { rts } = this, auto = gl.autoClear; gl.autoClear = false;
    this.#pinta(gl, this.claro, origen.texture, 1 / this.w, 1 / this.h, rts[0]);
    for (let i = 1; i < NIVELES; i++) this.#pinta(gl, this.baja, rts[i - 1].texture, .5 / rts[i - 1].width, .5 / rts[i - 1].height, rts[i]);
    for (let i = NIVELES - 1; i > 0; i--) this.#pinta(gl, this.sube, rts[i].texture, 1 / rts[i].width, 1 / rts[i].height, rts[i - 1]);
    gl.autoClear = auto;
  }
  dispose() { for (const r of this.rts) r.dispose(); for (const m of [this.claro, this.baja, this.sube]) m.dispose(); this.lienzo.dispose(); }
}

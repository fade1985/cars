// Exposición automática: mide el brillo de la imagen y la aclara bajo los árboles o la oscurece a pleno sol, poco a poco, como el ojo.
// Todo se queda en la tarjeta gráfica, en una textura de un solo píxel: leerla desde JavaScript pararía el juego en cada fotograma.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { fase } from './suave.js';
import { movil } from './ligero.js';

export const BRILLO = .2, FUERZA = .5, MIN = .75, MAX = 1.45; // brillo medio que se busca, qué parte de la diferencia se corrige (1, toda) y topes
export const AL_SOL = 2.4, A_LA_SOMBRA = 1.1; // por segundo: deslumbrarse se pasa antes que acostumbrarse a lo oscuro
const ANCHO = 32, ALTO = 18; // puntos que se miran
const CADA = movil ? 4 : 1; // se mide uno de cada tantos fotogramas

export class PaseExposicion extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.falta = 0; this.dt = 0; this.rts = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    this.valor = { value: this.rts[0].texture }; // uniforme para quien la aplique
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { imagen: { value: null }, previa: { value: null }, dt: { value: 0 }, corte: { value: 1 }, fase }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      // cuenta más el centro y algo menos lo de arriba: manda la carretera, no el cielo
      fragmentShader: /* glsl */`uniform sampler2D imagen, previa; uniform float dt, corte, fase;
        void main(){ float s = 0., n = 0.;
          for (int y = 0; y < ${ALTO}; y++) for (int x = 0; x < ${ANCHO}; x++) { vec2 c = vec2(float(x), float(y)), q = (c - vec2(${((ANCHO - 1) / 2).toFixed(1)}, 7.)) / vec2(12., 6.); float w = exp(-dot(q, q));
            vec2 u = (c + fract(fase + vec2(.7548777, .5698403) * (c.x + c.y * ${ANCHO}.))) / vec2(${ANCHO}., ${ALTO}.); s += log2(max(dot(min(textureLod(imagen, u, 0.).rgb, vec3(4.)), vec3(.2126, .7152, .0722)), .002)) * w; n += w; }
          float quiere = clamp(pow(${BRILLO.toFixed(3)} / exp2(s / n), ${FUERZA.toFixed(3)}), ${MIN.toFixed(3)}, ${MAX.toFixed(3)}), antes = texelFetch(previa, ivec2(0), 0).r;
          float k = corte > .5 ? 1. : 1. - exp(-dt * (quiere < antes ? ${AL_SOL.toFixed(2)} : ${A_LA_SOMBRA.toFixed(2)}));
          gl_FragColor = vec4(mix(antes, quiere, k), 0., 0., 1.); }` });
    this.lienzo = new FullScreenQuad(this.mat);
  }
  // corte: la cámara ha saltado a otro sitio, así que no hay nada a lo que acostumbrarse
  preparar(dt, corte) { this.dt += dt; if (corte) this.falta = 0; this.mat.uniforms.dt.value = this.dt; this.mat.uniforms.corte.value = +corte; }
  render(gl, _, origen) {
    if (this.falta-- > 0) return; this.falta = CADA - 1; this.dt = 0;
    const u = this.mat.uniforms; u.imagen.value = origen.texture; u.previa.value = this.rts[0].texture;
    gl.setRenderTarget(this.rts[1]); this.lienzo.render(gl); this.rts.reverse(); this.valor.value = this.rts[0].texture;
  }
  dispose() { for (const r of this.rts) r.dispose(); this.mat.dispose(); this.lienzo.dispose(); }
}

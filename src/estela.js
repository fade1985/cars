// Desenfoque de movimiento para las vistas desde el coche: cada punto del paisaje se emborrona según lo que se ha movido en pantalla
// desde el fotograma anterior. El coche va con la cámara, así que se queda nítido; el fondo de la carretera apenas se mueve y también.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Rivales, MAX_RIVALES } from './suave.js';

const OBTURA = 1 / 110, TOPE = .035, MUESTRAS = 8; // segundos de exposición, recorrido máximo en anchos de pantalla y lecturas
const pase = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + fragmentShader });

export class PaseEstela extends Pass {
  constructor(cam, fondo) { // fondo: textura con la distancia a la cámara en el canal g, la que ya calcula la sombra de contacto
    super(); this.cam = cam; this.quieto = matchMedia('(prefers-reduced-motion: reduce)'); this.enabled = false; this.antes = new THREE.Matrix4(); this.sitio = new THREE.Vector3(); this.hay = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    // Primero, a media resolución: cuánto se mueve cada punto (rg) y si es del coche (b)
    this.mide = pase({ fondo: { value: fondo }, px: { value: new THREE.Vector2() }, foco: { value: new THREE.Vector2() }, antes: { value: new THREE.Matrix4() }, coche: { value: new THREE.Matrix4() }, parte: { value: 0 }, ...(this.rivales = new Rivales()).u }, /* glsl */`
      uniform highp sampler2D fondo; uniform vec2 foco, px; uniform mat4 antes, coche, rival[${MAX_RIVALES}], antesRival[${MAX_RIVALES}]; uniform int rivales; uniform float parte;
      vec4 sitio(vec2 q){ float z = texture2D(fondo, q).g; return vec4((q * 2. - 1.) / foco * z, -z, 1.); }
      bool esCoche(vec4 p){ vec3 c = (coche * p).xyz; return abs(c.x) < 1.02 && c.y > .06 && c.y < 1.85 && c.z > -2.05 && c.z < 2.7; }
      void main(){
        vec4 p = sitio(u), a = antes * p;
        for (int i = 0; i < ${MAX_RIVALES}; i++) { if (i >= rivales) break; vec3 r = (rival[i] * p).xyz; if (abs(r.x) < 1.02 && r.y > .06 && r.y < 1.95 && abs(r.z) < 2.7) { a = antesRival[i] * p; break; } } // un rival que va a tu ritmo se ve nítido
        vec2 v = a.w > 0. ? (u - (a.xy / a.w * .5 + .5)) * parte : vec2(0.);
        // con los vecinos, el borde del coche no sale a escalones
        bool c = esCoche(p) || esCoche(sitio(u + vec2(px.x, 0.))) || esCoche(sitio(u - vec2(px.x, 0.))) || esCoche(sitio(u + vec2(0., px.y))) || esCoche(sitio(u - vec2(0., px.y)));
        gl_FragColor = vec4(v * min(1., ${TOPE} / max(length(v), 1e-5)), c ? 1. : 0., 1.); }`);
    this.junta = pase({ imagen: { value: null }, mov: { value: this.rt.texture } }, /* glsl */`
      uniform sampler2D imagen, mov;
      void main(){
        vec3 c = texture2D(imagen, u).rgb, m = texture2D(mov, u).rgb; gl_FragColor = vec4(c, 1.); if (m.b > .01 || length(m.rg) < .0008) return;
        float grano = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) - .5, s = 1.; c = min(c, vec3(8.));
        for (int i = 0; i < ${MUESTRAS}; i++) { vec2 q = clamp(u + m.rg * ((float(i) + .5 + grano) / ${MUESTRAS}. - .5), 0., 1.); float w = textureLod(mov, q, 0.).b > .01 ? 0. : 1.; c += min(textureLod(imagen, q, 0.).rgb, vec3(8.)) * w; s += w; }
        gl_FragColor = vec4(c / s, 1.); }`);
    this.lienzo = new FullScreenQuad(this.mide);
  }
  // Antes de dibujar: cuánto se ha movido la cámara. `coche`: matriz del coche en el mundo; sin ella no hay estela
  preparar(dt, coche, rivales = []) {
    const { cam, mide: { uniforms: u } } = this; cam.updateMatrixWorld(); const e = cam.projectionMatrix.elements;
    this.enabled = !!coche && this.hay && dt > 0 && !this.quieto.matches && this.sitio.distanceToSquared(cam.position) < 36; // un salto de cámara no deja estela
    if (this.enabled) { u.foco.value.set(e[0], e[5]); u.antes.value.multiplyMatrices(this.antes, cam.matrixWorld); u.coche.value.copy(coche).invert().multiply(cam.matrixWorld); u.parte.value = Math.min(1, OBTURA / dt); }
    this.rivales.preparar(rivales, cam, this.antes); this.antes.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.sitio.copy(cam.position); this.hay = !!coche;
  }
  setSize(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rt.setSize(a, b); this.mide.uniforms.px.value.set(1 / a, 1 / b); }
  render(gl, destino, origen) {
    this.lienzo.material = this.mide; gl.setRenderTarget(this.rt); this.lienzo.render(gl);
    this.junta.uniforms.imagen.value = origen.texture; this.lienzo.material = this.junta; gl.setRenderTarget(this.renderToScreen ? null : destino); this.lienzo.render(gl);
  }
  dispose() { this.rt.dispose(); this.mide.dispose(); this.junta.dispose(); this.lienzo.dispose(); }
}

// Sombra de contacto: oscurece rincones, bajos y encuentros con el suelo a partir de la profundidad ya dibujada.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const RADIO = 1.3, MUESTRAS = 12, LEJOS = 240; // metros a los que llega la sombra, y distancia a la que deja de calcularse
const HONDO = 'uniform highp sampler2D fondo; uniform vec2 planos; float hondo(vec2 q){ float d = texture2D(fondo, q).x; return planos.x * planos.y / (planos.y - d * (planos.y - planos.x)); }';
const vertexShader = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class PaseContacto extends Pass {
  constructor(cam, fuerza = 1) {
    super(); this.cam = cam;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.calculo = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false, vertexShader,
      uniforms: { fondo: { value: null }, planos: { value: new THREE.Vector2() }, foco: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } },
      fragmentShader: /* glsl */`varying vec2 u; uniform vec2 foco, px; ${HONDO}
        vec3 sitio(vec2 q){ float z = hondo(q); return vec3((q * 2. - 1.) / foco * z, -z); }
        void main(){
          vec3 p = sitio(u); float z = -p.z; if (z > ${LEJOS.toFixed(1)}) { gl_FragColor = vec4(1., min(z, 6e4), 0., 1.); return; }
          vec3 a = sitio(u + vec2(px.x, 0.)) - p, b = p - sitio(u - vec2(px.x, 0.)), c = sitio(u + vec2(0., px.y)) - p, d = p - sitio(u - vec2(0., px.y));
          vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); // de cada lado, el vecino más próximo: así no se rompe en los bordes
          float R = min(${RADIO.toFixed(2)}, .16 * z / foco.y * 2.), r = R * foco.y * .5 / z; // radio en alto de pantalla
          float giro = 6.2832 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), s = 0.;
          for (int i = 0; i < ${MUESTRAS}; i++) {
            float t = (float(i) + .5) / ${MUESTRAS.toFixed(1)}, w = giro + t * 6.2832 * 5.;
            vec3 v = sitio(u + vec2(cos(w) * foco.x / foco.y, sin(w)) * r * t) - p; float l = dot(v, v), f = max(0., 1. - l / (R * R));
            s += f * f * max(0., dot(v, n) - .012 - z * .0012) / (sqrt(l) + .02);
          }
          float o = 1. - s / ${MUESTRAS.toFixed(1)} * 4.6;
          gl_FragColor = vec4(mix(clamp(o, 0., 1.), 1., smoothstep(${(LEJOS * .5).toFixed(1)}, ${LEJOS.toFixed(1)}, z)), z, 0., 1.);
        }`,
    });
    this.mezcla = new THREE.ShaderMaterial({ // suaviza el grano sin mezclar superficies a distinta distancia. Deja en el alfa la distancia a la cámara a toda resolución: la usan los rayos de sol y el suavizado. Negativa, es algo fugaz (suave.js)
      depthTest: false, depthWrite: false, toneMapped: false, vertexShader,
      uniforms: { imagen: { value: null }, sombra: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, fuerza: { value: fuerza }, fondo: this.calculo.uniforms.fondo, planos: this.calculo.uniforms.planos },
      fragmentShader: /* glsl */`varying vec2 u; uniform sampler2D imagen; uniform highp sampler2D sombra; uniform vec2 px; uniform float fuerza; ${HONDO}
        void main(){ vec4 yo = texture2D(imagen, u); vec3 c = yo.rgb; float z = texture2D(sombra, u).g, s = 0., k = 0.;
          if (z < ${LEJOS.toFixed(1)}) {
            for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec2 m = texture2D(sombra, u + (vec2(float(i), float(j)) - 1.5) * px).rg; float w = 1e-3 + max(0., 1. - abs(m.g - z) / (.12 + z * .01)); s += m.r * w; k += w; }
            float o = mix(1., s / k, fuerza * (1. - .25 * smoothstep(.5, 1.4, dot(c, vec3(.33))))); // a pleno sol pesa menos
            c *= mix(vec3(o), vec3(1.), vec3(.10, .05, 0.) * (1. - o));
          }
          gl_FragColor = vec4(c, min(hondo(u), 6e4) * (yo.a < .97 ? -1. : 1.)); }`,
    });
    this.lienzo = new FullScreenQuad(this.calculo);
  }
  setSize(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rt.setSize(a, b); this.calculo.uniforms.px.value.set(1 / a, 1 / b); this.mezcla.uniforms.px.value.set(1 / a, 1 / b); }
  render(gl, destino, origen) {
    const { cam, calculo: { uniforms: c }, mezcla } = this, e = cam.projectionMatrix.elements;
    c.fondo.value = origen.depthTexture; c.planos.value.set(cam.near, cam.far); c.foco.value.set(e[0], e[5]);
    this.lienzo.material = this.calculo; gl.setRenderTarget(this.rt); this.lienzo.render(gl);
    mezcla.uniforms.imagen.value = origen.texture; this.lienzo.material = mezcla; gl.setRenderTarget(this.renderToScreen ? null : destino); this.lienzo.render(gl);
  }
  dispose() { this.rt.dispose(); this.calculo.dispose(); this.mezcla.dispose(); this.lienzo.dispose(); }
}

// Rayos de sol: el aire se ilumina donde el sol pasa entre las copas y queda oscuro donde lo tapan.
// Desde la cámara se recorre cada mirada preguntando a los mapas de sombra: el de cerca, con todo su detalle, y más allá el lejano.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mapaLejano } from './lejanas.js';
import { SOL } from './cielo.js';
import { NUBES, GLSL_NUBES } from './nubes.js';

const PASOS = 24, ALCANCE = 130, TURBIO = .022, CAPA = 16; // muestras por mirada, metros que se recorren, luz que recoge cada metro de aire y altura (m) a la que ese aire se va aclarando
const BLANCO = new THREE.Color(1, 1, 1);
const pase = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + fragmentShader });

export class PaseRayos extends Pass {
  constructor(cam, fondo) { // fondo: distancia a la cámara en el canal g, la que ya calcula la sombra de contacto
    super(); this.cam = cam; this.enabled = false; this.sol = null; this.fuerza = 0; // sol: la luz con su mapa de sombras; fuerza: 0 los apaga
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.marcha = pase({ ...mapaLejano, fondo: { value: fondo }, cerca: { value: null }, cercaM: { value: new THREE.Matrix4() }, foco: { value: new THREE.Vector2() }, ojo: { value: new THREE.Vector3() }, suelo: { value: 0 }, giro: { value: new THREE.Matrix3() }, sol: { value: SOL }, nubes: NUBES }, /* glsl */`
      uniform highp sampler2D fondo, cerca; uniform highp sampler2DShadow ljMapa; uniform mat4 cercaM, ljM; uniform vec2 foco, ljHay; uniform vec3 ojo, sol; uniform float suelo; uniform mat3 giro; ${GLSL_NUBES}
      float pasa(vec3 p){
        vec3 c = (cercaM * vec4(p, 1.)).xyz; vec2 e = abs(c.xy * 2. - 1.); if (max(e.x, e.y) < .98) return step(c.z, textureLod(cerca, c.xy, 0.).r);
        c = (ljM * vec4(p, 1.)).xyz; e = abs(c.xy * 2. - 1.); return ljHay.x > 0. && max(e.x, e.y) < 1. ? textureLod(ljMapa, c, 0.) : 1.;
      }
      void main(){
        float z = texture2D(fondo, u).g, grano = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); vec3 v = vec3((u * 2. - 1.) / foco, -1.); float largo = length(v), l = min(z * largo, ${ALCANCE.toFixed(1)}), s = 0.; vec3 rd = giro * (v / largo);
        for (int i = 0; i < ${PASOS}; i++) { float k = (float(i) + grano) / ${PASOS.toFixed(1)}, t = l * k * sqrt(k); vec3 p = ojo + rd * t; float aire = exp(-max(0., p.y - suelo - 4.) / ${CAPA.toFixed(1)}); if (aire > .02) s += pasa(p) * aire * smoothstep(2., 14., t) * exp(-t * ${TURBIO}) * sqrt(k); } // más muestras cerca, donde se distinguen, pero sin velar el coche
        float hacia = max(dot(rd, sol), 0.), fase = .24 + .34 * hacia * hacia * hacia + .30 * pow(hacia, 14.);
        gl_FragColor = vec4((1. - .75 * smoothstep(200., 3000., z)) * s * 1.5 * l / ${PASOS.toFixed(1)} * ${TURBIO} * fase * solEntreNubes((ojo + rd * min(l, 40.)).xz), 0., 0., 1.);
      }`);
    this.suma = pase({ imagen: { value: null }, luz: { value: this.rt.texture }, fondo: { value: fondo }, px: { value: new THREE.Vector2() }, tono: { value: new THREE.Color() } }, /* glsl */`uniform sampler2D imagen; uniform highp sampler2D luz, fondo; uniform vec2 px; uniform vec3 tono;
      void main(){ vec4 c = texture2D(imagen, u); float z = abs(c.a), s = 0., k = 0.; // en el alfa, la distancia a toda resolución: sin ella, los bordes del coche salen dentados; suaviza el grano sin que la luz del fondo se derrame sobre lo que está delante
        for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec2 q = u + (vec2(float(i), float(j)) - 1.5) * px; float w = 1e-3 + max(0., 1. - abs(texture2D(fondo, q).g - z) / (.4 + z * .12)); s += texture2D(luz, q).r * w; k += w; }
        s /= k; s *= 2.5 / (1. + 6.5 * s); // el rayo flojo dentro del bosque se nota, y el velo de los claros no lo tapa todo
        gl_FragColor = vec4(c.rgb * (1. - .35 * min(s, 1.)) + tono * s, c.a); }`);
    this.lienzo = new FullScreenQuad(this.marcha);
  }
  preparar(suelo) { // altura del suelo: el aire turbio está pegado a él
    const mapa = this.sol?.shadow.map?.depthTexture; this.enabled = this.fuerza > 0 && !!mapa; if (!this.enabled) return;
    const { cam, marcha: { uniforms: q } } = this, e = cam.projectionMatrix.elements; cam.updateMatrixWorld(); q.suelo.value = suelo; q.foco.value.set(e[0], e[5]); q.ojo.value.setFromMatrixPosition(cam.matrixWorld); q.giro.value.setFromMatrix4(cam.matrixWorld);
    q.cerca.value = mapa; q.cercaM.value = this.sol.shadow.matrix; this.suma.uniforms.tono.value.copy(this.sol.color).lerp(BLANCO, .22).multiplyScalar(this.fuerza);
  }
  setSize(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rt.setSize(a, b); this.suma.uniforms.px.value.set(1 / a, 1 / b); }
  render(gl, destino, origen) {
    this.lienzo.material = this.marcha; gl.setRenderTarget(this.rt); this.lienzo.render(gl);
    this.suma.uniforms.imagen.value = origen.texture; this.lienzo.material = this.suma; gl.setRenderTarget(this.renderToScreen ? null : destino); this.lienzo.render(gl);
  }
  dispose() { this.rt.dispose(); this.marcha.dispose(); this.suma.dispose(); this.lienzo.dispose(); }
}

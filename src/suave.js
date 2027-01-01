// Suavizado entre fotogramas: la cámara tiembla menos de un píxel en cada uno y el resultado se promedia con lo ya dibujado.
// Así se alisan cables, hojas y bordes, también los recortados por textura, que el suavizado de la tarjeta no ve.
// Cada punto se busca donde estaba antes: el paisaje, con el movimiento de la cámara; el coche, además con el suyo. Lo que ya no cuadra con sus vecinos se descarta y no deja rastro.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b); return r; };
export const PASOS = Array.from({ length: 8 }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]); // en píxeles
export const SALTO = 4; // metros: si la cámara se mueve más de un fotograma a otro, es un corte y se empieza de cero
export const fase = { value: 0 }; // cambia en cada fotograma: los tramados que la usan se funden en una transparencia lisa
const pase = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + fragmentShader });

// Los coches de los rivales también se mueven por su cuenta: estos pases llevan, de cada uno, cómo pasar de la cámara a él (`rival`) y de él a la imagen anterior (`antesRival`)
export const MAX_RIVALES = 3;
export class Rivales {
  constructor() { const l = () => Array.from({ length: MAX_RIVALES }, () => new THREE.Matrix4()); this.previas = l(); this.hay = 0; this.u = { rival: { value: l() }, antesRival: { value: l() }, rivales: { value: 0 } }; }
  // mundos: sus matrices ahora; antes: la proyección del fotograma anterior
  preparar(mundos, cam, antes) {
    const { u, previas } = this; u.rivales.value = mundos.length;
    mundos.forEach((m, i) => { if (i >= this.hay) previas[i].copy(m); u.rival.value[i].copy(m).invert().multiply(cam.matrixWorld); u.antesRival.value[i].multiplyMatrices(antes, previas[i]).multiply(u.rival.value[i]); previas[i].copy(m); }); this.hay = mundos.length;
  }
}

// Lo que solo está un fotograma en cada sitio, como los copos, se marca en el alfa para que no lo borre el promedio
export const fugaz = (mat) => Object.assign(mat, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });

export class PaseSuave extends Pass {
  // conFondo: la imagen llega recién dibujada, con su profundidad (móvil). Si no, trae en el alfa la distancia a la cámara, negativa en lo fugaz
  constructor(cam, conFondo) {
    super(); this.cam = cam; this.n = 0; this.hay = false; this.corte = true; this.antes = new THREE.Matrix4(); this.antesCoche = new THREE.Matrix4(); this.sitio = new THREE.Vector3(); this.mira = new THREE.Vector3(); this.v = new THREE.Vector3(); this.m = new THREE.Matrix4();
    this.rts = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    const u = this.u = { imagen: { value: null }, fondo: { value: null }, previa: { value: null }, planos: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, foco: { value: new THREE.Vector2() }, tiembla: { value: new THREE.Vector2() }, ahora: { value: new THREE.Vector2() }, antes: { value: new THREE.Matrix4() }, antesCoche: { value: new THREE.Matrix4() }, coche: { value: new THREE.Matrix4() }, hay: { value: 0 }, ...(this.rivales = new Rivales()).u };
    this.junta = pase(u, /* glsl */`uniform sampler2D imagen, previa; uniform highp sampler2D fondo; uniform vec2 px, foco, tiembla, planos; uniform mat4 antes, antesCoche, coche, rival[${MAX_RIVALES}], antesRival[${MAX_RIVALES}]; uniform int rivales; uniform float hay;
      vec3 a(vec3 c){ c = clamp(c, 0., 60.); c /= 1. + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); } // brillo y color aparte, y lo muy brillante comprimido: un destello no arrastra a los vecinos
      vec3 de(vec3 y){ vec3 c = max(vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z), 0.); return c / max(1. - max(c.r, max(c.g, c.b)), 1e-2); }
      vec4 lee(vec2 q){ vec4 c = textureLod(imagen, q, 0.); ${conFondo ? 'float d = textureLod(fondo, q, 0.).x, z = min(planos.x * planos.y / (planos.y - d * (planos.y - planos.x)), 6e4); c.a = c.a < .97 ? -z : z;' : ''} return c; }
      vec3 pasado(vec2 q){ // cinco lecturas en vez de una: la imagen no se va emborronando al moverse
        vec2 p = q / px - .5, f = fract(p), b = (floor(p) + .5) * px, w0 = f * (-.5 + f * (1. - .5 * f)), w3 = f * f * (-.5 + .5 * f), w = 1. - w0 - w3, c = b + px * f * (.5 + f * (2. - 1.5 * f)) / w, l = b - px, r = b + 2. * px;
        return (a(textureLod(previa, c, 0.).rgb) * w.x * w.y + a(textureLod(previa, vec2(l.x, c.y), 0.).rgb) * w0.x * w.y + a(textureLod(previa, vec2(r.x, c.y), 0.).rgb) * w3.x * w.y + a(textureLod(previa, vec2(c.x, l.y), 0.).rgb) * w.x * w0.y + a(textureLod(previa, vec2(c.x, r.y), 0.).rgb) * w.x * w3.y) / (1. - (w0.x + w3.x) * (w0.y + w3.y));
      }
      void main(){
        vec4 yo = lee(u); vec3 c = a(yo.rgb), s = c, s2 = c * c, lo = c, hi = c; float z = abs(yo.a), pasa = step(yo.a, 0.); vec2 cual = vec2(0.);
        for (int i = 0; i < 9; i++) { if (i == 4) continue; vec2 o = vec2(float(i % 3) - 1., float(i / 3) - 1.); vec4 t = lee(u + o * px); vec3 y = a(t.rgb); s += y; s2 += y * y; lo = min(lo, y); hi = max(hi, y); if (abs(t.a) < z) { z = abs(t.a); cual = o; } } // en los bordes manda lo de delante
        vec2 q = u + cual * px; vec4 p = vec4((q * 2. - 1. + tiembla) / foco * z, -z, 1.); vec3 k = (coche * p).xyz;
        bool mio = abs(k.x) < 1.05 && k.y > .05 && k.y < 1.95 && abs(k.z) < 2.75; vec4 v = (mio ? antesCoche : antes) * p;
        if (!mio) for (int i = 0; i < ${MAX_RIVALES}; i++) { if (i >= rivales) break; vec3 r = (rival[i] * p).xyz; if (abs(r.x) < 1.05 && r.y > .05 && r.y < 1.95 && abs(r.z) < 2.75) { v = antesRival[i] * p; break; } }
        vec2 viene = u - ((q + tiembla * .5) - (v.xy / max(v.w, 1e-3) * .5 + .5)); float fuera = v.w <= 0. || any(lessThan(viene, vec2(0.))) || any(greaterThan(viene, vec2(1.))) ? 1. : 0.;
        if (hay < .5 || fuera > .5) { gl_FragColor = vec4(de(c), 1.); return; }
        vec3 m = s / 9., e = sqrt(max(s2 / 9. - m * m, 0.)) * 1.15, h = pasado(viene); lo = max(lo, m - e); hi = min(hi, m + e);
        vec3 mitad = (lo + hi) * .5, medio = (hi - lo) * .5 + 1e-4, d = h - mitad, r = abs(d / medio); h = mitad + d / max(1., max(r.x, max(r.y, r.z)));
        float anda = length((viene - u) / px); gl_FragColor = vec4(de(mix(h, c, max(mix(.09, .26, smoothstep(.5, 14., anda)), pasa * .75))), 1.);
      }`);
    this.afila = pase({ imagen: { value: null }, px: u.px, cuanto: { value: .30 } }, /* glsl */`uniform sampler2D imagen; uniform vec2 px; uniform float cuanto; // devuelve el detalle fino que se pierde al promediar; los bordes marcados no se tocan, que volverían a salir dentados
      void main(){ vec3 c = texture2D(imagen, u).rgb, n = texture2D(imagen, u + vec2(0., px.y)).rgb, s = texture2D(imagen, u - vec2(0., px.y)).rgb, e = texture2D(imagen, u + vec2(px.x, 0.)).rgb, o = texture2D(imagen, u - vec2(px.x, 0.)).rgb;
        vec3 lo = min(c, min(min(n, s), min(e, o))), hi = max(c, max(max(n, s), max(e, o))); float a = dot(lo, vec3(.33)), b = dot(hi, vec3(.33)), k = cuanto * (1. - smoothstep(.16, .6, (b - a) / (a + b + .02)));
        gl_FragColor = vec4(clamp(c + (c * 4. - n - s - e - o) * k, lo, hi), 1.); }`);
    this.lienzo = new FullScreenQuad(this.junta);
  }
  setSize(w, h) { for (const r of this.rts) r.setSize(w, h); this.u.px.value.set(1 / w, 1 / h); this.hay = false; }
  olvidar() { this.hay = false; }
  // Antes de dibujar. Deja la cámara temblada; `soltar` la devuelve a su sitio. `coche`: su matriz en el mundo
  preparar(coche, rivales = []) {
    const { cam, u, v, m } = this; cam.updateMatrixWorld(); const e = cam.projectionMatrix.elements; cam.getWorldDirection(v);
    const corte = this.corte = !this.hay || this.sitio.distanceToSquared(cam.position) > SALTO * SALTO || v.dot(this.mira) < .8; this.sitio.copy(cam.position); this.mira.copy(v);
    u.hay.value = +!corte; u.foco.value.set(e[0], e[5]); u.antes.value.multiplyMatrices(this.antes, cam.matrixWorld);
    u.coche.value.copy(coche).invert().multiply(cam.matrixWorld); u.antesCoche.value.multiplyMatrices(this.antes, this.antesCoche).multiply(u.coche.value); this.rivales.preparar(rivales, cam, this.antes);
    this.antes.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.antesCoche.copy(coche); this.hay = true;
    this.n = (this.n + 1) % PASOS.length; fase.value = (fase.value + .618034) % 1; const [x, y] = PASOS[this.n]; this.proy = (this.proy ||= m).copy(cam.projectionMatrix);
    u.tiembla.value.set(x * 2 * u.px.value.x, y * 2 * u.px.value.y); e[8] += u.tiembla.value.x; e[9] += u.tiembla.value.y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  soltar() { const { cam } = this; cam.projectionMatrix.copy(this.proy); cam.projectionMatrixInverse.copy(this.proy).invert(); }
  render(gl, destino, origen) {
    const { rts, u, cam, lienzo, afila } = this; u.imagen.value = origen.texture; u.fondo.value = origen.depthTexture; u.planos.value.set(cam.near, cam.far); u.previa.value = rts[0].texture;
    lienzo.material = this.junta; gl.setRenderTarget(rts[1]); lienzo.render(gl); rts.reverse();
    afila.uniforms.imagen.value = rts[0].texture; lienzo.material = afila; gl.setRenderTarget(this.renderToScreen ? null : destino); lienzo.render(gl);
  }
  dispose() { for (const r of this.rts) r.dispose(); this.junta.dispose(); this.afila.dispose(); this.lienzo.dispose(); }
}

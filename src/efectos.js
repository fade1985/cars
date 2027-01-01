// Efectos que solo se ven con nieve: haces de los faros en el aire frío, reflejo del lago helado y la nieve que levantan las ruedas.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { nieve } from './nieve.js';
import { fugaz } from './suave.js';

const FAROS = [[-.60, .64, -1.86], [.60, .64, -1.86]]; // respecto al centro de gravedad del coche
const pase = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u;\n' + fragmentShader });

export class PaseHaz extends Pass {
  constructor(cam, fondo) { // fondo: distancia a la cámara en el canal g, la que ya calcula la sombra de contacto
    super(); this.cam = cam; this.enabled = false; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.luz = pase({ fondo: { value: fondo }, foco: { value: new THREE.Vector2() }, faros: { value: [new THREE.Vector3(), new THREE.Vector3()] }, dir: { value: new THREE.Vector3() } }, /* glsl */`uniform highp sampler2D fondo; uniform vec2 foco; uniform vec3 faros[2], dir;
      void main(){ float z = texture2D(fondo, u).g, grano = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); vec3 p = vec3((u * 2. - 1.) / foco * z, -z), luz = vec3(0.); float l = length(p); vec3 rd = p / l;
        for (int k = 0; k < 2; k++) { vec3 c = faros[k] + dir * 10.; float b = dot(rd, c), h = 132. - dot(c, c) + b * b; if (h <= 0.) continue; h = sqrt(h);
          float t0 = max(0., b - h), t1 = min(l, b + h), dt = (t1 - t0) / 16.; if (dt <= 0.) continue; float s = 0.;
          for (int i = 0; i < 16; i++) { vec3 q = rd * (t0 + dt * (float(i) + grano)) - faros[k]; float x = dot(q, dir), w = length(q - dir * x) / (.09 + max(0., x) * .21); s += step(0., x) * exp(-w * w * 2.6) * exp(-x * .15) / (.35 + x * .16); }
          luz += s * dt * vec3(1., .83, .60) * .24; }
        gl_FragColor = vec4(luz, 1.); }`);
    this.suma = pase({ imagen: { value: null }, luz: { value: this.rt.texture }, px: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D imagen, luz; uniform vec2 px;
      void main(){ vec3 s = vec3(0.); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) s += texture2D(luz, u + (vec2(float(i), float(j)) - 1.5) * px).rgb; vec4 c = texture2D(imagen, u); gl_FragColor = vec4(c.rgb + s / 16., c.a); }`);
    this.lienzo = new FullScreenQuad(this.luz);
  }
  preparar(coche) { // la matriz del coche en el mundo; sin ella, faros apagados
    this.enabled = !!coche && nieve.value > 0; if (!this.enabled) return; const { cam, luz: { uniforms: q } } = this, e = cam.projectionMatrix.elements; cam.updateMatrixWorld(); q.foco.value.set(e[0], e[5]);
    FAROS.forEach((p, i) => q.faros.value[i].set(...p).applyMatrix4(coche).applyMatrix4(cam.matrixWorldInverse)); q.dir.value.set(0, -.035, -1).normalize().transformDirection(coche).transformDirection(cam.matrixWorldInverse);
  }
  setSize(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rt.setSize(a, b); this.suma.uniforms.px.value.set(1 / a, 1 / b); }
  render(gl, destino, origen) {
    this.lienzo.material = this.luz; gl.setRenderTarget(this.rt); this.lienzo.render(gl);
    this.suma.uniforms.imagen.value = origen.texture; this.lienzo.material = this.suma; gl.setRenderTarget(this.renderToScreen ? null : destino); this.lienzo.render(gl);
  }
  dispose() { this.rt.dispose(); this.luz.dispose(); this.suma.dispose(); this.lienzo.dispose(); }
}

// Reflejo planar: la escena vista desde debajo del lago, a media resolución
export class Espejo {
  constructor(gl) {
    this.gl = gl; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.matriz = new THREE.Matrix4(); this.cuenta = 0; this.cerca = false;
    this.p = new THREE.Plane(); this.v = new THREE.Vector3(); this.w = new THREE.Vector4(); this.q = new THREE.Vector4();
  }
  medir(w, h, pr) { this.rt.setSize(Math.ceil(w * pr / 2), Math.ceil(h * pr / 2)); }
  dibujar(esc, cam, mundo, agua, ocultos, activo) {
    const u = agua.material.uniforms; if (mundo.rios.length || !activo) { u.hayEspejo.value = 0; return; }
    if (this.cuenta++ % 20 === 0) { let m = 1e9; const l = mundo.lagoAgua; for (let i = 0; i < l.length; i += 2) m = Math.min(m, (l[i] - cam.position.x) ** 2 + (l[i + 1] - cam.position.z) ** 2); this.cerca = m < 700 * 700; }
    if (!this.cerca || cam.position.y < mundo.nivel + .1) { u.hayEspejo.value = 0; return; }
    const { gl, cam: c, v } = this, y = mundo.nivel; cam.updateMatrixWorld(); esc.updateMatrixWorld();
    c.position.setFromMatrixPosition(cam.matrixWorld); v.set(0, 0, -1).transformDirection(cam.matrixWorld).add(c.position); v.y = 2 * y - v.y; c.position.y = 2 * y - c.position.y;
    c.up.set(0, 1, 0).transformDirection(cam.matrixWorld); c.up.y *= -1; c.lookAt(v); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.matriz.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // plano de corte oblicuo en la superficie: lo que hay bajo el agua no se refleja
    this.p.setComponents(0, 1, 0, -y + .05).applyMatrix4(c.matrixWorldInverse); const k = this.w.set(this.p.normal.x, this.p.normal.y, this.p.normal.z, this.p.constant), e = c.projectionMatrix.elements, q = this.q;
    q.set((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = [agua, ...ocultos].map(o => [o, o.visible]), auto = gl.shadowMap.autoUpdate; for (const [o] of vis) o.visible = false; gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(this.rt); gl.render(esc, c); gl.setRenderTarget(null); gl.shadowMap.autoUpdate = auto; for (const [o, b] of vis) o.visible = b;
    u.espejo.value = this.rt.texture; u.espejoM.value.copy(this.matriz); u.hayEspejo.value = 1;
  }
}

// Nieve que levantan las cuatro ruedas: nube fina que se queda atrás y terrones que caen. d = vida, tamaño y si es terrón
export function crearVentisca(esc, sol) {
  const N = 2200, p = new Float32Array(N * 3), d = new Float32Array(N * 3), v = new Float32Array(N * 3), g = new THREE.BufferGeometry(), alto = { value: 720 }; let k = 0, ac = 0;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('d', new THREE.BufferAttribute(d, 3));
  const m = new THREE.Points(g, fugaz(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto, sol: { value: sol } },
    vertexShader: `attribute vec3 d; uniform float alto; uniform vec3 sol; varying vec3 v; varying float contra; void main(){ v = d; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; contra = pow(max(dot(normalize(position - cameraPosition), sol), 0.), 3.);
      float m = d.z > .5 ? d.y : d.y * (1. + (1. - d.x) * 3.5); gl_PointSize = d.x > 0. ? min(alto * .35, max(1.2, m * projectionMatrix[1][1] * alto * .5 / -q.z)) : 0.; }`,
    fragmentShader: `varying vec3 v; varying float contra; void main(){ if (v.x <= 0.) discard; vec2 c = gl_PointCoord - .5; float r = length(c) * 2.;
      vec3 col = mix(vec3(.62, .69, .84), vec3(.98, .95, .94), clamp(.55 - c.y, 0., 1.)) + vec3(.55, .36, .20) * contra;
      float a = v.z > .5 ? smoothstep(1., .7, r) * min(1., v.x * 3.) : smoothstep(1., 0., r) * v.x * .42; if (a < .004) discard; gl_FragColor = vec4(col, a); }` })));
  m.frustumCulled = false; m.visible = false; esc.add(m);
  return { malla: m, limpiar() { d.fill(0); ac = 0; g.attributes.d.needsUpdate = true; }, medir(h) { alto.value = h; }, actualizar(f, dt, ejes) {
    m.visible = nieve.value > 0; if (!m.visible) return;
    const w = Math.abs(f.velocidad), S = Math.sin(f.rumbo), C = Math.cos(f.rumbo); ac = Math.min(120, ac + (f.aire || w < 1.5 ? 0 : Math.min(1, w / 22) * 900 + Math.max(f.derrape, f.patina > .5 ? f.patina : 0) * 500) * dt);
    for (; ac > 1; ac--) { const i = k++ % N, l = k & 1 ? .72 : -.72, eje = ejes[(k >> 1) % 3 ? 1 : 0], terron = Math.random() < .55, x = f.x + S * eje + C * l, z = f.z + C * eje - S * l, a = terron ? .32 : .5;
      p.set([x + (Math.random() - .5) * .2, f.y + .06 + Math.random() * .12, z + (Math.random() - .5) * .2], i * 3);
      v.set([f.vx * a * Math.random() + C * l * (.6 + Math.random() * 1.8), .5 + Math.random() * (terron ? 1.3 + w * .07 : .7), f.vz * a * Math.random() - S * l * (.6 + Math.random() * 1.8)], i * 3);
      d.set([1, terron ? .02 + Math.random() ** 3 * .08 : .26 + Math.random() * .3, +terron], i * 3); }
    for (let i = 0; i < N; i++) { const j = i * 3; if (d[j] <= 0) continue; const t = d[j + 2] > .5; d[j] = Math.max(0, d[j] - dt * (t ? 1.1 : .85)); v[j + 1] -= dt * (t ? 9 : .9); if (!t) { v[j] *= 1 - dt * 1.4; v[j + 2] *= 1 - dt * 1.4; }
      for (let a = 0; a < 3; a++) p[j + a] += v[j + a] * dt; if (t && v[j + 1] < 0 && p[j + 1] < f.y - .1) d[j] = 0; }
    g.attributes.position.needsUpdate = g.attributes.d.needsUpdate = true;
  } };
}

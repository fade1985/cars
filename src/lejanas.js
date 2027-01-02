// Lo que tapan árboles y casas más allá de la sombra de cerca: la sombra lejana del sol y cuánto cielo se ve desde cada sitio.
// Ni el sol ni los árboles se mueven, así que los dos mapas se guardan y solo se rehacen al avanzar unas decenas de metros.
import * as THREE from 'three';

const ALCANCE = 600, LADO = 3072, HONDO = 1400, PASO = 40; // sombra: metros a cada lado, píxeles del mapa y fondo; y metros que hay que avanzar para rehacerla
const ANCHO = 360, FINO = 512, BORRON = 1.35; // cielo tapado: metros a cada lado, píxeles, y paso del desenfoque en píxeles
const TINTE = 'vec3(.42, .46, .39)'; // lo que queda de la luz del cielo con todo tapado: la que pasa entre las hojas llega verdosa

const u = { ljMapa: { value: null }, ljM: { value: new THREE.Matrix4() }, ljSol: { value: new THREE.Vector3(0, 1, 0) }, ljCielo: { value: null }, ljZona: { value: new THREE.Vector4() }, ljHay: { value: new THREE.Vector2() }, ljCorre: { value: new THREE.Vector2() } }; // ljZona: centro (xz), altura de referencia y metros; ljHay: si hay sombra y si hay cielo; ljCorre: lo avanzado desde que se hizo el mapa de cerca, en medios mapas
export const mapaLejano = { ljMapa: u.ljMapa, ljM: u.ljM, ljHay: u.ljHay }; // para los rayos de sol
let conSombra = false;
// Para los materiales del escenario. `metros`: lo que se adelanta el punto hacia el sol para que nada se dé sombra a sí mismo
export function usarLejanas(s, metros = .5) {
  Object.assign(s.uniforms, u); s.fragmentShader = `#define LEJANAS ${metros.toFixed(2)}\n${conSombra ? '#define LEJANAS_SOL\n' : ''}` + s.fragmentShader;
}

const PARS = /* glsl */`
#ifdef LEJANAS
uniform vec3 ljSol; uniform vec2 ljHay; uniform vec4 ljZona; uniform sampler2D ljCielo;
float cieloTapado(vec3 p) { // 0, a cielo abierto; 1, bajo una copa cerrada
  vec2 q = (p.xz - ljZona.xy) / ljZona.w; float m = max(abs(q.x), abs(q.y)); if (ljHay.y <= 0. || m >= 1.) return 0.;
  vec2 c = textureLod(ljCielo, q * .5 + .5, 0.).rg; float alto = c.g / max(c.r, 1e-3) - (p.y - ljZona.z);
  return c.r * smoothstep(.5, 6., alto) * (1. - smoothstep(.85, 1., m));
}
#endif
#ifdef LEJANAS_SOL
uniform highp sampler2DShadow ljMapa; uniform mat4 ljM; uniform vec2 ljCorre;
// cerca: la sombra de siempre; c: dónde cae el punto en su mapa. Al acercarse al borde, manda la lejana
float conLejana(float cerca, vec4 c, vec3 p) {
  vec2 b = abs(c.xy / c.w * 2. - 1. - ljCorre); float w = 1. - smoothstep(.75, .90, max(b.x, b.y)); if (w >= 1. || ljHay.x <= 0.) return cerca;
  vec3 q = (ljM * vec4(p + ljSol * LEJANAS, 1.)).xyz; vec2 e = abs(q.xy * 2. - 1.); float m = max(e.x, e.y); if (m >= 1.) return cerca;
  float gira = 6.28318 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), lejos = 0.;
  for (int i = 0; i < 4; i++) { float t = float(i) * 2.39996 + gira; lejos += textureLod(ljMapa, vec3(q.xy + vec2(cos(t), sin(t)) * sqrt((float(i) + .5) * .25) * ${(1.5 / LADO).toFixed(7)}, q.z), 0.); }
  return mix(mix(lejos * .25, 1., smoothstep(.85, 1., m)), cerca, w);
}
#endif`;
const C = THREE.ShaderChunk, SITIO = '(cameraPosition - vViewPosition * mat3(viewMatrix))', CERCA = /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*: 1\.0);/;
if (C.lights_pars_begin.includes('cieloTapado')); // ya puesto: al recargar en desarrollo el módulo puede ejecutarse dos veces
else if (!CERCA.test(C.lights_fragment_begin) || !C.lights_fragment_end.includes('RE_IndirectDiffuse( irradiance')) console.warn('Three ha cambiado: no hay sombra lejana');
else {
  C.lights_pars_begin += PARS;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(CERCA, `#ifdef LEJANAS_SOL
		directLight.color *= conLejana( $1, receiveShadow ? vDirectionalShadowCoord[ i ] : vec4( 9., 9., 0., 1. ), ${SITIO} );
		#else
		directLight.color *= $1;
		#endif`);
  C.lights_fragment_end = /* glsl */`
#if defined( LEJANAS ) && defined( RE_IndirectDiffuse )
{ float tapa = cieloTapado(${SITIO}); irradiance *= mix(vec3(1.), ${TINTE}, tapa);
  #if defined( RE_IndirectSpecular ) && ! defined( REFLEJO )
    radiance *= 1. - .6 * tapa; clearcoatRadiance *= 1. - .6 * tapa;
  #endif
}
#endif
` + C.lights_fragment_end;
}

export const sinLejanas = () => u.ljHay.value.set(0, 0); // en el garaje y en el retrato del menú; la próxima actualización los rehace

const pase = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader });
// Todo lo de una zona que da sombra, sin adornos: casas y muros con su malla, y lo plantado en las calles
export function bultos(grupo, plantado) {
  const casas = []; grupo.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.castShadow) casas.push(o); });
  return { casas, plantado: plantado.filter(r => r.oscuro?.mallas.some(o => o.material.alphaTest)) };
}

export class Lejanas {
  constructor(gl, movil) {
    this.gl = gl; this.turno = 0; this.hecho = { sol: null, cielo: null }; conSombra = !movil; const lado = movil ? 256 : FINO, opc = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false };
    if (conSombra) {
      const t = this.rt = new THREE.WebGLRenderTarget(LADO, LADO, { format: THREE.RedFormat }); t.depthTexture = new THREE.DepthTexture(LADO, LADO, THREE.UnsignedIntType); Object.assign(t.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); u.ljMapa.value = t.depthTexture; gl.initRenderTarget(t); // el retrato del menú ya lo lee
    }
    this.a = new THREE.WebGLRenderTarget(lado, lado, opc); this.b = new THREE.WebGLRenderTarget(lado, lado, opc); u.ljCielo.value = this.a.texture;
    this.camSol = new THREE.OrthographicCamera(-ALCANCE, ALCANCE, ALCANCE, -ALCANCE, 0, HONDO); this.camAlta = new THREE.OrthographicCamera(-ANCHO, ANCHO, ANCHO, -ANCHO, 0, 2000);
    this.escSol = new THREE.Scene(); this.escAlta = new THREE.Scene(); for (const e of [this.escSol, this.escAlta]) e.matrixWorldAutoUpdate = false;
    const max = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide }, base = this.base = { value: 0 };
    this.mCasa = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.mTejado = new THREE.ShaderMaterial({ ...max, uniforms: { base }, vertexShader: 'varying float y; uniform float base; void main(){ vec4 p = modelMatrix * vec4(position, 1.); y = p.y - base; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(1., max(y, 0.), 0., 1.); }' });
    // copa vista desde arriba: una mancha redonda, más floja hacia fuera
    this.mCopa = new THREE.ShaderMaterial({ ...max, uniforms: { base }, vertexShader: `varying vec2 q; varying float y; uniform float base; void main(){ q = position.xy; vec4 pie = modelMatrix * instanceMatrix[3]; float tam = length(instanceMatrix[0].xyz), alt = length(instanceMatrix[1].xyz);
      y = pie.y + 8.2 * alt - base; gl_Position = projectionMatrix * viewMatrix * vec4(pie.xyz + vec3(q.x, 0., q.y) * 3.6 * tam, 1.); }`, fragmentShader: 'varying vec2 q; varying float y; void main(){ float a = smoothstep(1., .35, length(q)) * .9; gl_FragColor = vec4(a, a * max(y, 0.), 0., 1.); }' });
    this.borra = pase({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec2 s = vec2(0.); float n = 0.; for (int i = -4; i <= 4; i++) { float x = float(i), w = exp(-x * x * .13); s += texture2D(t, u + d * x).rg * w; n += w; } gl_FragColor = vec4(s / n, 0., 1.); }');
    this.lienzo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.borra); this.lienzo.frustumCulled = false; this.camPlana = new THREE.Camera();
  }
  // El mapa de cerca no se rehace en cada fotograma (guardada.js), pero el paso a la sombra lejana sí va con la cámara: si no, daría un salto. x, z: dónde debería estar el centro
  centrar(sol, x, z) { const p = (this.q ||= new THREE.Vector3()).set(x, sol.target.position.y, z).project(sol.shadow.camera); u.ljCorre.value.set(p.x, p.y); }
  // El árbol lejano, mirando al sol en vez de a la cámara
  #sombraArbol(veg) {
    return this.mArbol ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: null }, sol: u.ljSol }, vertexShader: `attribute float esp; uniform vec3 sol; varying vec2 q; void main(){
      vec4 pie = modelMatrix * instanceMatrix[3]; float tam = length(instanceMatrix[0].xyz), alt = length(instanceMatrix[1].xyz); vec3 der = normalize(cross(vec3(0., 1., 0.), sol)), arr = cross(sol, der);
      q = (uv + vec2(esp, step(.33, sol.y))) / vec2(3., 2.); gl_Position = projectionMatrix * viewMatrix * vec4(pie.xyz + vec3(0., ${veg.centro.toFixed(2)} * alt, 0.) + (der * position.x * tam + arr * position.y * alt) * ${veg.medio.toFixed(2)}, 1.); }`,
      fragmentShader: 'uniform sampler2D map; varying vec2 q; void main(){ if (texture2D(map, q).a < .35) discard; gl_FragColor = vec4(1.); }' });
  }
  #poblar(esc, { veg, bultos: b }, casa, arbol, c, alcance) {
    const quien = casa === this.mCasa ? 'enSol' : 'enAlto'; esc.children.length = 0;
    const mete = (o) => { o.parent = esc; esc.children.push(o); };
    for (const o of b.casas) { const n = o.userData[quien] ||= Object.assign(new THREE.Mesh(o.geometry, casa), { matrixAutoUpdate: false }); n.matrixWorld.copy(o.matrixWorld); mete(n); }
    for (const t of veg.teselas.values()) { if (!t.malla) continue; const s = t.malla.boundingSphere, p = t.malla.position; if (Math.hypot(p.x + s.center.x - c.x, p.z + s.center.z - c.z) > alcance * 1.42 + s.radius) continue;
      let n = t[quien]; if (!n) { n = t[quien] = new THREE.InstancedMesh(t.malla.geometry, arbol, 1); n.instanceMatrix = t.malla.instanceMatrix; n.count = t.malla.count; n.frustumCulled = false; n.matrixAutoUpdate = false; n.matrixWorld.makeTranslation(p); } mete(n); }
    if (casa === this.mCasa) for (const r of b.plantado) for (const o of r.oscuro.mallas) if (o.material.alphaTest) { // setos y árboles de las calles
      const n = o.userData.enSol ||= new THREE.InstancedMesh(o.geometry, o.material, 1); if (n.count !== r.n || !n.userData.listo) { n.instanceMatrix = new THREE.InstancedBufferAttribute(r.base.slice(0, r.n * 16), 16); n.count = r.n; n.frustumCulled = false; n.matrixAutoUpdate = false; n.userData.listo = true; } mete(n); }
  }
  #dibuja(esc, cam, rt, claro = 0) {
    const { gl } = this, col = gl.getClearColor(this.color ||= new THREE.Color()), a = gl.getClearAlpha(); gl.setClearColor(0, claro); gl.setRenderTarget(rt); gl.render(esc, cam); gl.setRenderTarget(null); gl.setClearColor(col, a);
  }
  #sol(foco, zona, sol) {
    const c = this.camSol, P = ALCANCE * 2 / LADO, q = this.q ||= new THREE.Vector3(), R = this.R ||= new THREE.Matrix4(); u.ljSol.value.copy(sol);
    R.lookAt(sol, q.set(0, 0, 0), c.up); const inv = this.I ||= new THREE.Matrix4(); q.copy(foco).applyMatrix4(inv.copy(R).transpose()); q.x = Math.round(q.x / P) * P; q.y = Math.round(q.y / P) * P; q.applyMatrix4(R); // de píxel en píxel: al rehacerlo no baila
    c.position.copy(q).addScaledVector(sol, HONDO / 2); c.quaternion.setFromRotationMatrix(R); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const m = this.#sombraArbol(zona.veg); m.uniforms.map.value = zona.veg.mLam.map; this.#poblar(this.escSol, zona, this.mCasa, m, foco, ALCANCE); this.#dibuja(this.escSol, c, this.rt);
    u.ljM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); u.ljHay.value.x = 1;
  }
  #cielo(foco, zona) {
    const c = this.camAlta, P = ANCHO * 2 / this.a.width, x = Math.round(foco.x / P) * P, z = Math.round(foco.z / P) * P; this.base.value = Math.round(foco.y) - 60;
    c.position.set(x, foco.y + 1000, z); c.up.set(0, 0, 1); c.lookAt(x, foco.y, z); c.updateMatrixWorld();
    // el mapa se lee con +x a la derecha y +z arriba: la cámara, mirando hacia abajo, lo pondría en espejo
    c.projectionMatrix.makeOrthographic(ANCHO, -ANCHO, ANCHO, -ANCHO, 0, 2000); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.#poblar(this.escAlta, zona, this.mTejado, this.mCopa, foco, ANCHO); this.#dibuja(this.escAlta, c, this.a);
    const { t, d } = this.borra.uniforms, p = BORRON / this.a.width * (this.a.width / FINO); for (const [de, a, dx, dy] of [[this.a, this.b, p, 0], [this.b, this.a, 0, p]]) { t.value = de.texture; d.value.set(dx, dy); this.#dibuja(this.lienzo, this.camPlana, a); }
    u.ljZona.value.set(x, z, this.base.value, ANCHO); u.ljHay.value.y = 1;
  }
  // zona: { veg, bultos }. Un mapa por fotograma como mucho; `ya`, los dos de golpe
  actualizar(foco, zona, sol, ya = false) {
    this.turno++; const caduca = (h, i) => !h || ya || !u.ljHay.value.getComponent(i) || h.zona !== zona || !h.sol.equals(sol) || Math.hypot(foco.x - h.x, foco.z - h.z) > PASO || (h.n !== zona.veg.puestas && this.turno - h.turno > 45);
    for (const k of conSombra ? ['sol', 'cielo'] : ['cielo']) { if (!caduca(this.hecho[k], +(k === 'cielo'))) continue;
      this.hecho[k] = { zona, sol: sol.clone(), x: foco.x, z: foco.z, n: zona.veg.puestas, turno: this.turno }; if (k === 'sol') this.#sol(foco, zona, sol); else this.#cielo(foco, zona); if (!ya) return; }
  }
}

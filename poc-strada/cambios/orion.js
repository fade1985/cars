// Nuestro Orion en el motor de Strada: se cuelga del coche suyo, que se esconde pero sigue mandando (física, luces, sombra de contacto).
// Strada no usa los materiales ni las luces de three.js, así que lleva un material propio con su misma luz, su bruma y su reflejo del entorno.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { common } from '../strada/src/light.js';
import orion from '../../public/datos/orion.glb?url';

const EJES = [[-.698, -1.2225], [.698, -1.2225], [-.717, 1.3025], [.717, 1.3025]], RADIO = .292; // ruedas: delanteras y traseras, como en src/coche.js
const vertice = /* glsl */`
  varying vec3 P, N, L; varying vec2 st; varying vec3 tono;
  #ifdef INTERIOR
  attribute vec3 color;
  #endif
  void main() {
    st = uv; L = position; N = mat3(modelMatrix) * normal; P = (modelMatrix * vec4(position, 1.)).xyz; tono = vec3(1.);
    #ifdef INTERIOR
    tono = color;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const fragmento = common + /* glsl */`
  uniform sampler2D base, mr, rel, emi; uniform samplerCube probe; uniform vec3 liso; uniform vec4 clase; uniform float brake, lamps; // clase: brillo, barniz, hueco, cristal
  varying vec3 P, N, L; varying vec2 st; varying vec3 tono;
  void main() {
    vec3 V = normalize(cameraPosition - P), n = normalize(N), c = liso * tono; float metal = 0., rugoso = clase.x, abierto = 1.;
    #ifdef FOTOS
    c *= texture2D(base, st).rgb; vec4 m = texture2D(mr, st); rugoso = m.g; metal = m.b; abierto = smoothstep(.08, .42, m.r + 1. - clase.y);
    vec3 dx = dFdx(P), dy = dFdy(P); vec2 tx = dFdx(st), ty = dFdy(st); // relieve, sin guardar tangentes en la malla
    vec3 a = cross(dy, n), b = cross(n, dx), t = a * tx.x + b * ty.x, u = a * tx.y + b * ty.y; float k = inversesqrt(max(1e-12, max(dot(t, t), dot(u, u))));
    vec3 q = texture2D(rel, st).xyz * 2. - 1.; n = normalize(t * k * q.x + u * k * q.y + n * q.z);
    #endif
    if (dot(n, V) < 0.) n = -n;
    float nv = sat(dot(n, V)), f = pow(1. - nv, 5.), sol = surfaceLight(P, n), nl = max(0., dot(n, sun));
    vec3 h = normalize(V + sun), r = reflect(-V, n), ambiente = ambientLight(n, P);
    vec3 entorno = max(vec3(0.), (textureCube(probe, r, clase.y > .5 ? .2 : 1. + 4. * rugoso).rgb - .227) * 1.266 + .217);
    float barniz = clase.y * abierto, capa = mix(.05 + .13 * barniz + .22 * metal * (1. - rugoso), .95, f * mix(.25, 1., barniz)) * mix(.1, 1., abierto) * (1. - clase.z);
    vec3 col = c * (ambiente + keyLight * nl * sol) * mix(.35, 1., abierto) * (1. - .5 * capa) + entorno * capa;
    col += keyLight * sol * (1. - clase.z) * mix(.05, .35, barniz) * (pow(sat(dot(n, h)), 40.) * .3 + barniz * pow(sat(dot(n, h)), 900.) * 2.5);
    col *= mix(.55, 1., smoothstep(.0, .5, P.y - playerPos.y)); // los bajos, en la sombra del propio coche
    float luz = 0.;
    #ifdef PILOTO
    vec3 e = texture2D(emi, st).rgb; luz = step(.05, dot(e, vec3(1.))); col += e * (.1 + .55 * lamps + 1.5 * brake);
    #endif
    #ifdef FAROS
    float faro = smoothstep(-1.86, -1.93, L.z) * smoothstep(.40, .45, abs(L.x)) * smoothstep(.70, .66, abs(L.x)) * smoothstep(.55, .585, L.y) * smoothstep(.72, .69, L.y); col += vec3(1., .88, .66) * faro * lamps * .9 * (.4 + .6 * nv);
    #endif
    #ifdef CRISTAL
    gl_FragColor = vec4(aerial(entorno * mix(.2, .95, f) + c * ambiente * .3, P), mix(.34, .95, f)); return;
    #endif
    gl_FragColor = vec4(aerial(col, P), .04 + .116 * luz * step(.1, brake)); // en el alfa va la marca con la que Strada separa el coche del fondo al desenfocar
  }`;

const caja = (w, h, d, x, y, z, gris, giro = 0) => { const g = new T.BoxGeometry(w, h, d).rotateX(giro).translate(x, y, z), n = g.attributes.position.count; g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(gris), 3)); return g; };
function interior() { // el de src/orion.js, sin redondeos
  const hueco = caja(1.42, .56, 1.95, 0, .60, .35, .16); hueco.index.array.reverse(); const l = [hueco, caja(1.36, .2, .4, 0, .775, -.55, .13), caja(1.26, .05, .5, 0, .93, 1.3, .13), caja(1.25, .5, .13, 0, .75, 1.03, .24, .25), caja(.2, .055, .03, 0, 1.225, -.13, .06)];
  for (const x of [-.34, .34]) l.push(caja(.48, .14, .5, x, .47, .22, .24), caja(.46, .62, .13, x, .77, .49, .24, .2), caja(.25, .16, .08, x, 1.13, .565, .24, .15), caja(.25, .12, .07, x, 1.05, 1.13, .24, .15));
  const aro = new T.TorusGeometry(.18, .014, 8, 28).rotateX(-.4).translate(-.34, .93, -.27); aro.setAttribute('color', new T.BufferAttribute(new Float32Array(aro.attributes.position.count * 3).fill(.06), 3)); l.push(aro);
  return mergeGeometries(l);
}

let carga;
export const cargarOrion = () => carga ??= new GLTFLoader().loadAsync(orion).then(({ scene }) => { const p = {}; scene.traverse((o) => { if (o.isMesh) p[o.name] = o; }); return p; });

export async function vestirDeOrion(coche, capa, aniso = 8) {
  const p = await cargarOrion(), espejo = coche.data.lite;
  coche.traverse((o) => o.layers.disableAll());
  const material = (pieza, clase, defines, liso = 0xffffff, extra = {}) => {
    const m = pieza?.material, u = { ...coche.params, liso: { value: new T.Color(liso).convertLinearToSRGB() }, clase: { value: new T.Vector4(...clase) } };
    if (defines.FOTOS) for (const [k, t] of [['base', m.map], ['mr', m.metalnessMap], ['rel', m.normalMap], ['emi', m.emissiveMap]]) if (t) { if (t.colorSpace !== T.NoColorSpace) { t.colorSpace = T.NoColorSpace; t.needsUpdate = true; } t.anisotropy = aniso; u[k] = { value: t }; } // Strada trabaja en el color de pantalla
    return new T.ShaderMaterial({ name: 'Orion', vertexShader: vertice, fragmentShader: fragmento, uniforms: u, defines, ...extra });
  };
  const pon = (padre, geo, mat, orden = -40) => { const o = new T.Mesh(geo, mat); o.layers.set(capa); o.renderOrder = orden; o.frustumCulled = false; padre.add(o); return o; };
  const cuerpo = coche.shell;
  pon(cuerpo, (espejo ? p.lejos : p.carroceria).geometry, material(p.carroceria, [.4, 1, 0, 0], { FOTOS: 1, FAROS: 1 }));
  pon(cuerpo, p.pilotos.geometry, material(p.pilotos, [.3, 1, 0, 0], { FOTOS: 1, PILOTO: 1 }));
  if (!espejo) {
    pon(cuerpo, p.forro.geometry, material(null, [.95, 0, .7, 0], {}, 0x0d0d0e));
    pon(cuerpo, interior(), material(null, [.95, 0, .7, 0], { INTERIOR: 1 }, 0xffffff));
    pon(cuerpo, p.cristales.geometry, material(null, [.04, 1, 0, 1], { CRISTAL: 1 }, 0x040606, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }), 30);
  }
  const goma = material(p.goma, [.9, 0, 0, 0], { FOTOS: 1 }), tapa = material(p.tapacubos, [.5, 0, 0, 0], { FOTOS: 1 });
  const ruedas = EJES.map(([x, z]) => { const r = new T.Group(), g = new T.Group(); r.rotation.order = g.rotation.order = 'YXZ'; r.position.set(x, RADIO, z); g.rotation.y = x < 0 ? Math.PI : 0; const giro = new T.Group(); giro.add(g); r.add(giro); pon(g, p.goma.geometry, goma); pon(g, p.tapacubos.geometry, tapa); coche.add(r); return { r, giro }; });
  // Se mueven con las suyas, que van primero las de atrás
  const pose = coche.pose; coche.pose = function (...a) {
    pose.apply(this, a); const [atras, , , , , , , , delante = atras, ride] = a, escala = coche.data.radius / RADIO;
    ruedas.forEach(({ r, giro }, i) => { const suya = coche.rims[i < 2 ? i + 2 : i - 2]; giro.rotation.x = -(i < 2 ? delante : atras) * escala; r.rotation.y = i < 2 ? suya.rotation.y : 0; r.position.y = RADIO + (suya.userData.rideOffset ?? 0); });
  };
}

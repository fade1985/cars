// Muros de piedra seca, piedra a piedra. De cerca, cada una es una pieza suelta con su forma, su giro y su tono; de lejos se meten en el núcleo (calle.js), que lleva la foto del muro.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { azar } from './mundo.js';
import { perforable } from './maqueta.js';
import { ojo } from './ramas.js';
import { movil } from './ligero.js';
import { usarGrano } from './firmes.js';

const HASTA = movil ? 38 : 75, TROZO = 18; // metros a los que dejan de verse, y largo de muro que se dibuja de una vez
const HUNDE = .36, HILADA = .2, GRUESO = .41; // lo que baja el muro bajo el suelo, alto medio de una hilada y grueso, de cara a cara

// Por dónde va un cierre: cada tramo, con el suelo en sus dos puntas
export function tramosDe(m, v, { s0, s1, lat, n, puntos }) {
  return Array.from({ length: n }, (_, i) => {
    const a = puntos ? puntos[i] : m.anotado(v, s0 + (s1 - s0) * i / n, lat, {}), b = puntos ? puntos[i + 1] : m.anotado(v, s0 + (s1 - s0) * (i + 1) / n, lat, {});
    return { a, b, ya: m.altura(a.x, a.z), yb: m.altura(b.x, b.z), L: Math.hypot(b.x - a.x, b.z - a.z), fi: -Math.atan2(b.z - a.z, b.x - a.x) };
  });
}
// Con una reja encima, cada tramo va a nivel para que apoye; sin ella, sigue la cuesta
export const aNivel = (remate) => !!remate && remate !== 'seto';

// Una piedra que cabe en un cubo de un metro: seis caras algo torcidas, los cantos rotos y alguna esquina partida
function piedra(r) {
  const P = [], v = (x, y, z) => new THREE.Vector3(x, y, z), tuerce = (n, k) => n.add(v(r() - .5, r() - .5, r() - .5).multiplyScalar(k)).normalize(), S = [-1, 1];
  for (const s of S) P.push([tuerce(v(s, 0, 0), .16), .47], [tuerce(v(0, s, 0), .16), .47], [tuerce(v(0, 0, s), .16), .47]);
  for (const s of S) for (const t of S) for (const n of [v(s, t, 0), v(s, 0, t), v(0, s, t)]) P.push([tuerce(n, .5), .575 + r() * .065]);
  for (const x of S) for (const y of S) for (const z of S) if (r() < .8) P.push([tuerce(v(x, y, z), .5), .62 + r() * .1]);
  const puntos = [], q = v(0, 0, 0), M = new THREE.Matrix3(); // los vértices: donde se cortan tres planos sin que otro los deje fuera
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const [a, b, c] = [P[i], P[j], P[k]]; M.set(...a[0].toArray(), ...b[0].toArray(), ...c[0].toArray()); if (Math.abs(M.determinant()) < .02) continue;
    q.set(a[1], b[1], c[1]).applyMatrix3(M.invert()); if (P.every(([n, d]) => n.dot(q) < d + 1e-6) && !puntos.some(p => p.distanceToSquared(q) < .0009)) puntos.push(q.clone());
  }
  const g = new ConvexGeometry(puntos), p = g.attributes.position, n = g.attributes.normal, junto = puntos.map(() => v(0, 0, 0)), de = [], x = v(0, 0, 0);
  for (let i = 0; i < p.count; i++) { x.fromBufferAttribute(p, i); const k = puntos.findIndex(u => u.distanceToSquared(x) < 1e-8); de.push(k); junto[k].add(v(0, 0, 0).fromBufferAttribute(n, i)); }
  for (const u of junto) u.normalize(); for (let i = 0; i < p.count; i++) { x.fromBufferAttribute(n, i).multiplyScalar(.6).addScaledVector(junto[de[i]], .4).normalize(); n.setXYZ(i, x.x, x.y, x.z); } // cantos gastados, sin perder las caras
  return g;
}
// Las 24 maneras de apoyar un cubo: con una sola piedra, ninguna enseña la misma cara que la de al lado
const APOYOS = (() => { const l = [], e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap(q => [new THREE.Vector3(...q), new THREE.Vector3(...q).negate()]); for (const x of e) for (const y of e) if (Math.abs(x.dot(y)) < .5) l.push(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); return l; })();

// Coloca las piedras de un cierre, hilada a hilada. Devuelve [matriz, tono, calidez, suelo, rumbo de la pared, 1 si remata el muro y 2 si está caída]
export function colocar(m, v, c, r) {
  const T = tramosDe(m, v, c), sale = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), plano = aNivel(c.remate), largo = T.reduce((s, t) => s + t.L, 0); let s = 0; for (const t of T) { t.s = s; s += t.L; }
  const en = (d) => { let i = T.length - 1; while (i > 0 && d < T[i].s) i--; const t = T[i], k = (d - t.s) / t.L, y = t.ya + (t.yb - t.ya) * k; return { t, x: t.a.x + (t.b.x - t.a.x) * k, z: t.a.z + (t.b.z - t.a.z) * k, suelo: y, alto: plano ? Math.max(t.ya, t.yb) + c.alto : y + c.alto, sube: plano ? 0 : Math.atan2(t.yb - t.ya, t.L) }; };
  const pon = (x, y, z, w, h, f, fi, sube, ladeo, suelo, rumbo, cielo) => { q.setFromEuler(e.set((r() - .5) * ladeo, fi + (r() - .5) * ladeo * 1.2, sube + (r() - .5) * ladeo, 'YXZ')); const A = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, f)).multiply(APOYOS[r() * 24 | 0]); sale.push([A, r(), r(), suelo, rumbo, cielo]); };
  const H = c.alto + HUNDE, nh = Math.max(2, Math.round(H / HILADA)), altos = Array.from({ length: nh }, (_, i) => (.75 + r() * .6) * (1.2 - .35 * i / nh)), suma = altos.reduce((a, b) => a + b), cotas = [0]; for (const a of altos) cotas.push(cotas.at(-1) + a / suma);
  const junta = (i, d, alto) => cotas[i] * alto + (i && i < nh ? .030 * Math.sin(d * 2.1 + i * 1.9) + .034 * Math.sin(d * .83 + i * 4.1) : 0); // entre hilada e hilada, nunca a nivel
  let altas = []; // huecos que ya llena una piedra de dos hiladas de la de abajo
  for (let i = 0; i < nh; i++) {
    const sig = []; let d = -r() * .25;
    while (d < largo) {
      const ya = altas.find(([a, b]) => d >= a - .1 && d < b); if (ya) { d = ya[1]; continue; }
      let w = .19 + r() ** 1.5 * .38; const tope = altas.find(([a]) => a > d); if (tope && d + w > tope[0] - .1) w = tope[0] - d;
      const doble = i + 2 < nh && w > .26 && r() < .2, a = Math.max(0, d), b = Math.min(largo, d + w); d += w; if (b - a < .07) continue; if (doble) sig.push([a, b]);
      const remata = i === nh - 1, p = en((a + b) / 2), y0 = p.suelo - HUNDE, alto = p.alto - y0, dm = (a + b) / 2, c0 = junta(i, dm, alto), h = (junta(i + (doble ? 2 : 1), dm, alto) - c0) * (remata ? .7 + r() * .65 : 1); if (remata && r() < .1) continue; // alguna se ha caído
      const fuera = (r() - .5) * .07, sn = Math.sin(p.t.fi), cs = Math.cos(p.t.fi);
      pon(p.x + sn * fuera, y0 + c0 + h / 2, p.z + cs * fuera, (b - a) * 1.1, h * 1.13, GRUESO * (.9 + r() * .24), p.t.fi, p.sube, remata ? .24 : .17, p.suelo, p.t.fi, +remata);
    }
    altas = sig;
  }
  if (!c.remate) for (let d = r() * 2; d < largo; d += .5 + r() * 2.4) { // y unas cuantas, caídas al pie
    const p = en(d), l = (r() < .5 ? -1 : 1) * (.27 + r() ** 2 * .35), x = p.x + Math.sin(p.t.fi) * l, z = p.z + Math.cos(p.t.fi) * l, k = .09 + r() ** 2 * .17, y = m.altura(x, z); pon(x, y + k * .14, z, k * 1.4, k * .8, k, r() * 6.28, 0, .6, y, p.t.fi, 2);
  }
  return sale;
}

// Granito y gneis con su grano, líquenes claros, musgo donde se guarda el agua y tierra al pie
function material(ruido) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .45 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido }; s.uniforms.ojoPiedra = ojo; usarGrano(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dato; uniform vec3 ojoPiedra; varying vec3 pP, pN, pAzar; varying vec4 pDato; varying float pFuera;').replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      vec3 centro = instanceMatrix[3].xyz; transformed *= 1. - .45 * smoothstep(${(HASTA * .72).toFixed(1)}, ${HASTA.toFixed(1)}, distance(centro.xz, ojoPiedra.xz)); // de lejos encogen hasta quedar dentro del núcleo
      vec3 desde = mat3(instanceMatrix) * transformed; pP = centro + desde; pN = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
      pAzar = fract(centro.zxy * vec3(7.13, 5.37, 9.71)) * 9.; pDato = dato; float rumbo = mod(dato.w, 100.) - 10.; pFuera = abs(dot(desde.xz, vec2(sin(rumbo), cos(rumbo))));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      uniform sampler2D ruido, grano; varying vec3 pP, pN, pAzar; varying vec4 pDato; varying float pFuera;
      vec3 tresCaras(vec3 p, vec3 w) { return texture2D(ruido, p.zy).rgb * w.x + texture2D(ruido, p.xz).rgb * w.y + texture2D(ruido, p.xy).rgb * w.z; }`)
      .replace('#include <map_fragment>', /* glsl */`
        vec3 rn = normalize(pN), rw = pow(abs(rn), vec3(5.)); rw /= rw.x + rw.y + rw.z;
        vec3 ra = smoothstep(.25, .75, tresCaras(pP * .42 + pAzar, rw)), rb = smoothstep(.2, .8, tresCaras(pP * 1.9 + pAzar.yzx, rw)), rc = smoothstep(.25, .75, texture2D(ruido, pP.xz * .11).rgb); // ra y rb van con la piedra; rc, con el sitio
        float alto = pP.y - pDato.z, cielo = step(60., pDato.w), grieta = 1. - smoothstep(0., .07, abs(ra.g - .5 + (rb.r - .5) * .22));
        vec3 pc = mix(mix(vec3(.170, .158, .140), vec3(.330, .298, .250), pDato.x), vec3(.34, .240, .150), smoothstep(.7, 1., pDato.y) * .6);
        pc *= (.70 + .42 * ra.r + .26 * rb.r) * (.84 + .32 * rb.b) * (1. - .42 * grieta);
        float humedo = 1. - smoothstep(.05, .75, alto + (rc.r - .5) * .7);
        float liquen = smoothstep(.60, .72, ra.b * .35 + rb.g * .45 + rc.g * .2) * smoothstep(.1, .55, alto); pc = mix(pc, mix(vec3(.40, .41, .35), vec3(.37, .29, .11), smoothstep(.72, .9, rb.b * .5 + rc.b * .5)), liquen * .55);
        float musgo = smoothstep(.50, .74, rc.g * .42 + ra.r * .28 + rb.g * .22 + humedo * .24 + max(rn.y, 0.) * .20 - .10 * step(60., pDato.w) - .08); pc = mix(pc, mix(vec3(.050, .062, .018), vec3(.150, .165, .050), rb.g * .7 + rb.b * .3), musgo * .85);
        float tierra = 1. - smoothstep(-.02, .26, alto + (rb.g - .5) * .2 + (rc.r - .5) * .22); pc = mix(pc, vec3(.215, .140, .080) * (.6 + .7 * rb.b), tierra * .8); // del tono de la hojarasca
        float junta = mix(.32, 1., smoothstep(.07, .185, pFuera)); junta = mix(junta, 1., cielo * smoothstep(-.1, .5, rn.y)); if (pDato.w > 160.) junta = .9; // entre piedra y piedra apenas entra luz
        diffuseColor.rgb = pc * junta;
        float alt = (ra.r * .024 - grieta * .008 + musgo * rb.g * .010) * exp(-length(vViewPosition) * .05);
        vec3 gx = texture2D(grano, (pP.zy + pAzar.xy) * .7).rgb * 2. - 1., gy = texture2D(grano, (pP.xz + pAzar.yz) * .7).rgb * 2. - 1., gz = texture2D(grano, (pP.xy + pAzar.zx) * .7).rgb * 2. - 1.;
        vec3 picado = vec3(0., gx.y, gx.x) * rw.x + vec3(gy.x, 0., gy.y) * rw.y + vec3(gz.x, gz.y, 0.) * rw.z;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), q1 = cross(sy, normal), q2 = cross(normal, sx); float de = dot(sx, q1) * faceDirection;
          vec3 nn = abs(de) * normal - sign(de) * (dFdx(alt) * q1 + dFdy(alt) * q2); float ln = length(nn); if (ln > 1e-9) normal = nn / ln; normal = normalize(normal + mat3(viewMatrix) * picado * .75); }`);
  };
  return mat;
}
// El núcleo: la foto del muro, que de cerca solo asoma en sombra por las juntas. Se oscurece en el color de cada vértice
export function nucleo(mat) {
  const antes = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); s.uniforms.ojoPiedra = ojo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 ojoPiedra;').replace('#include <color_vertex>', `#include <color_vertex>
      vColor.rgb *= 1. - (normal.y > .5 ? .3 : .7) * (1. - smoothstep(${(HASTA * .72).toFixed(1)}, ${HASTA.toFixed(1)}, distance((modelMatrix * vec4(position, 1.)).xz, ojoPiedra.xz))); // por arriba le da el cielo`);
  };
  return mat;
}

// Hace de rodal (recorte.js) para que no salgan en el reflejo del coche, pero va por trozos de muro: las piedras no se mueven
export class Piedras {
  constructor(grupo, m, ruido) {
    const base = piedra(azar(41)), mat = perforable(material(ruido)), trozos = new Map(), r = azar(43); this.oscuro = null; this.n = 0;
    for (const K of m.calles) for (const c of K.cierres) if (c.tipo === 'seca') for (const p of colocar(m, K.v, c, r)) { const e = p[0].elements, k = Math.floor(e[12] / TROZO) + ',' + Math.floor(e[14] / TROZO); let t = trozos.get(k); if (!t) trozos.set(k, t = []); t.push(p); this.n++; }
    this.vista = { mallas: [...trozos.values()].map((l) => {
      const g = new THREE.BufferGeometry(), dato = new Float32Array(l.length * 4); for (const a in base.attributes) g.setAttribute(a, base.attributes[a]);
      const o = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([M, tono, calido, suelo, rumbo, cielo], i) => { o.setMatrixAt(i, M); dato.set([tono, calido, suelo, rumbo + 10 + cielo * 100], i * 4); });
      g.setAttribute('dato', new THREE.InstancedBufferAttribute(dato, 4)); o.castShadow = !movil; o.receiveShadow = true; o.computeBoundingSphere(); grupo.add(o); return o;
    }) };
  }
  recortar() { for (const o of this.vista.mallas) { const { center: c, radius } = o.boundingSphere; o.visible = Math.hypot(c.x - ojo.value.x, c.z - ojo.value.z) < HASTA + radius; } }
}

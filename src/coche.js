// Ford Orion de tercera generación (1990-93), modelado por código a partir de fotos y de sus medidas reales:
// 4,23 m de largo, 1,69 de ancho, 1,40 de alto y 2,525 de batalla. Las cotas de ventanillas, faros, puertas y pilotos se
// midieron sobre las fotos, calculando la posición de la cámara a partir de las ruedas.
// El morro mira a -z; origen en el suelo, en el centro de gravedad.
//
// La chapa se dibuja en plano y luego se dobla. Cada zona tiene una superficie S(a, b) → punto 3D, y las piezas
// (paneles, faros, molduras, juntas) son polígonos en (a, b) que se trocean y se llevan a esa superficie:
//   faja(u, y)  contorno de la carrocería; u = metros desde el centro del morro, por el costado derecho, hasta la zaga
//   tapa(x, z)  capó y maletero
//   lateral(z, y), delantera(k, h), trasera(k, h)  costados y lunas del habitáculo
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COCHE } from './fisica.js';
import { lienzo, textura } from './texturas.js';
import { azar } from './mundo.js';

const EJE_D = -1.2225, EJE_T = 1.3025, R = .292, RA = .362, VIA = .722; // ejes, rueda, paso de rueda y media vía
const { min, max, abs, sqrt, sin, cos, PI } = Math;
const mezcla = (a, b, t) => a + (b - a) * t, paso = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function suave(pts) { // curva suave que pasa por los puntos; fuera de ellos, constante
  const m = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1]; if (x >= pts.at(-1)[0]) return pts.at(-1)[1];
    let i = 1; while (x > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i], L = b - a, t = (x - a) / L, t2 = t * t, t3 = t2 * t;
    return p * (2 * t3 - 3 * t2 + 1) + m[i - 1] * L * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m[i] * L * (t3 - t2);
  };
}
const recta = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return mezcla(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };

// ---------- superficies ----------
const planta = new THREE.Path(); planta.moveTo(0, -2.02);
planta.bezierCurveTo(.20, -2.02, .40, -2.00, .55, -1.957); planta.bezierCurveTo(.71, -1.911, .792, -1.80, .808, -1.57); planta.bezierCurveTo(.823, -1.37, .845, -1.0, .845, -.5);
planta.lineTo(.845, .8); planta.bezierCurveTo(.845, 1.2, .838, 1.5, .824, 1.80); planta.bezierCurveTo(.812, 2.04, .755, 2.125, .59, 2.160); planta.bezierCurveTo(.43, 2.194, .2, 2.21, 0, 2.21);
const NP = 1200, PL = planta.getSpacedPoints(NP), LARGO = planta.getLength();
const enPlanta = (u) => { // punto y normal hacia fuera; más allá de los extremos, el lado simétrico
  let s = 1; if (u < 0) { u = -u; s = -1; } if (u > LARGO) { u = 2 * LARGO - u; s = -s; }
  const f = u / LARGO * NP, i = min(NP - 1, f | 0), t = f - i, a = PL[i], b = PL[i + 1], p = PL[max(0, i - 8)], q = PL[min(NP, i + 9)];
  let nx = q.y - p.y, nz = p.x - q.x; if (i < 8 || i > NP - 9) { const k = min(1, min(u, LARGO - u) / (8 * LARGO / NP)); nx *= k; } const n = Math.hypot(nx, nz);
  return [s * mezcla(a.x, b.x, t), mezcla(a.y, b.y, t), s * nx / n, nz / n];
};
const U = (z) => { let a = .7, b = LARGO - .7; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (enPlanta(m)[1] < z) a = m; else b = m; } return (a + b) / 2; }; // z del costado → u
const UD = U(EJE_D), UT = U(EJE_T);
const TD = .562, TT = .628, BD = .215, BT = .335; // borde superior e inferior de los paragolpes
const escalon = (y0, a, b) => { const f = suave(a), g = suave(b); return (y) => y <= y0 ? f(y) : g(y); };
const hundeD = escalon(TD, [[.20, .055], [.225, .016], [.262, .004], [.292, .004], [.318, .020], [.36, .012], [.42, 0], [.52, .002], [.545, .006], [TD, .018]], [[TD, .046], [.63, .054], [.70, .070], [.80, .13]]);
const hundeT = escalon(TT, [[.33, .046], [.35, .034], [.38, .034], [.41, .036], [.44, .018], [.47, .003], [.52, 0], [.59, .002], [.612, .008], [TT, .022]], [[TT, .056], [.70, .060], [.88, .070], [1, .090]]);
const hundeL = (y) => .05 * max(0, (y - .60) / .35) ** 2 + .06 * max(0, (.48 - y) / .28) ** 2;
function faja(u, y, sale = 0) {
  const [x, z, nx, nz] = enPlanta(u), d = paso(.35, .92, -nz), t = paso(.35, .92, nz);
  let h = hundeL(y) * (1 - d - t) + hundeD(y) * d + hundeT(y) * t;
  for (const e of [UD, UT]) h -= .013 * max(0, 1 - abs(Math.hypot(u - e, y - R) - RA) / .16) ** 2; // aletas marcadas
  h -= sale; return [x - nx * h, y, z - nz * h];
}
const alto = suave([[-2, .690], [-1.85, .732], [-1.6, .785], [-1.3, .840], [-.8, .902], [-.3, .899], [.3, .896], [.9, .912], [1.3, .945], [1.62, .985], [1.95, .998], [2.2, .985]]);
const tapa = (x, z, sale = 0) => [x, alto(z) + (z < 0 ? .034 : .02) * (1 - (x / .78) ** 2) + sale, z];
const canto = (u) => { const nz = enPlanta(u)[3], z = enPlanta(u)[1]; return mezcla(z < -.75 ? .045 : z < 1.6 ? mezcla(.045, .026, paso(-.75, -.5, z)) + .036 * paso(.95, 1.5, z) : mezcla(.062, .045, paso(1.6, 1.9, z)), .03, paso(.35, .95, abs(nz))); }; // radio del borde
const borde = (u) => { const r = canto(u), [, , nx, nz] = enPlanta(u); let y = .9, q; for (let i = 0; i < 5; i++) { const p = faja(u, y - r); q = [p[0] - nx * r, 0, p[2] - nz * r]; y = tapa(q[0], q[2])[1]; } q[1] = y; return { r, q, y: y - r }; };
const filete = (u, t, sale = 0) => { const { r, q, y } = borde(u), [, , nx, nz] = enPlanta(u), a = t * PI / 2; return [q[0] + nx * (r + sale) * cos(a), y + (r + sale) * sin(a), q[2] + nz * (r + sale) * cos(a)]; };

// Habitáculo: montante delantero y trasero como rectas en (z, y)
const TECHO = suave([[-.04, 1.318], [.18, 1.336], [.5, 1.343], [.9, 1.339], [1.11, 1.328]]);
const A0 = [-.74, .895], A1 = [-.04, 1.318], C0 = [1.64, .985], C1 = [1.11, 1.328];
const [hombro, pie] = (() => { // arranque del habitáculo, a media vuelta del borde redondeado, para que no quede arista
  const a = [], b = []; for (let z = -1; z <= 1.8; z += .05) { const { r, q, y } = borde(U(z)), t = mezcla(.36, 1.35, paso(1.45, 1.64, z)); a.push([z, q[0] + r * cos(t) + .001]); b.push([z, y + r * sin(t)]); } return [recta(a), recta(b)]; })();
const anchoTecho = suave([[-.04, .570], [.5, .590], [1.11, .566]]);
function lateral(z, y, sale = 0) { const b = pie(z), h = (y - b) / (TECHO(z) - b); return [mezcla(hombro(z), anchoTecho(z), h) + .016 * sin(PI * min(1, max(0, h))) + sale, y, z]; }
const luna = (P0, P1, dy, dz0, dz1) => (k, h, sale = 0) => { // k = -1…1 de lado a lado, h = 0…1 de abajo arriba
  const y = mezcla(P0[1], P1[1], h), z = mezcla(P0[0], P1[0], h), x = lateral(z, y)[0], c = 1 - abs(k) ** 2.2, s = Math.sign(dz0);
  return [x * k, y + dy(h) * c + sale * .85, z + mezcla(dz0, dz1, h) * c + s * sin(PI * h) * .012 + s * sale * .5];
};
const delantera = luna(A0, A1, (h) => mezcla(.035, .05, h), -.13, -.09), trasera = luna(C0, C1, (h) => mezcla(.02, .05, h), .07, .05);

const detalle = (u) => { const n = abs(enPlanta(u)[3]), a = min(abs(u - UD), abs(u - UT)); return n > .1 && n < .99 ? .035 : a < .55 ? .05 : .12; }; // malla más fina en esquinas y aletas

// ---------- piezas ----------
const e3 = 1e-3, V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3();
function normal(S, a, b, sale) {
  const p = S(a, b, sale); V.fromArray(S(a + e3, b, sale)).sub(W.fromArray(S(a - e3, b, sale))); Q.fromArray(S(a, b + e3, sale)).sub(W.fromArray(S(a, b - e3, sale)));
  V.cross(Q).normalize(); if (V.x * p[0] + V.y * (p[1] - .6) + V.z * (p[2] - .1) * .6 < 0) V.negate(); return [V.x, V.y, V.z];
}
function doblar(S, tris, sale, uv) { // triángulos planos [(a, b) x 3] → malla sobre la superficie
  const pos = [], nor = [], tex = [];
  for (const t of tris) {
    const p = t.map(([a, b]) => S(a, b, sale)), n = t.map(([a, b]) => normal(S, a, b, sale));
    V.fromArray(p[1]).sub(W.fromArray(p[0])); Q.fromArray(p[2]).sub(W); V.cross(Q);
    const o = V.x * n[0][0] + V.y * n[0][1] + V.z * n[0][2] < 0 ? [0, 2, 1] : [0, 1, 2]; for (const i of o) { pos.push(...p[i]); nor.push(...n[i]); if (uv) tex.push(...uv(t[i])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); return g;
}
function redondo(pts, r = 0) { // contorno cerrado con las esquinas matadas
  if (!r) return pts; const o = [], n = pts.length;
  pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = min(r, la * .45) / la, rb = min(r, lb * .45) / lb;
    for (let k = 0; k <= 5; k++) { const t = k / 5, q = [0, 1].map(j => (1 - t) ** 2 * mezcla(p[j], a[j], ra) + 2 * t * (1 - t) * p[j] + t * t * mezcla(p[j], b[j], rb)); o.push(q); } });
  return o;
}
function panel(S, pts, { sale = 0, huecos = [], fino = .09, alza = 0, escala = [1, 1], uv = false } = {}) {
  const v2 = (l) => l.map(p => new THREE.Vector2(...p)), c = v2(pts), hs = huecos.map(v2); if (THREE.ShapeUtils.isClockWise(c)) c.reverse(); for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const todos = [...c, ...hs.flat()].map(p => [p.x, p.y]), paso = typeof fino === 'function' ? fino : () => fino / escala[0];
  let piezas = THREE.ShapeUtils.triangulateShape(c, hs).map(t => t.map(i => todos[i])); // y ahora se cortan con una cuadrícula: los bordes comunes se cortan igual, sin grietas
  const corta = (k, v) => { const o = []; for (const p of piezas) { const m = [[], []]; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = a[k] - v, db = b[k] - v; if (da <= 1e-7) m[0].push(a); if (da >= -1e-7) m[1].push(a); if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db), q = [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t)]; q[k] = v; m[0].push(q); m[1].push(q); } }); for (const q of m) if (q.length > 2 && q.some(a => abs(a[k] - v) > 1e-6)) o.push(q); } piezas = o; };
  const [x0, x1] = [min, max].map(f => f(...pts.map(p => p[0]))), [y0, y1] = [min, max].map(f => f(...pts.map(p => p[1]))), dy = (alza || (typeof fino === 'function' ? .07 : fino)) / escala[1];
  for (let x = x0 + paso(x0); x < x1; x += paso(x)) corta(0, x); for (let y = y0 + dy; y < y1; y += dy) corta(1, y);
  const tris = []; for (const q of piezas) for (let i = 1; i < q.length - 1; i++) tris.push([q[0], q[i], q[i + 1]]);
  return doblar(S, tris, sale, uv && (([a, b]) => [(a - x0) / (x1 - x0), (b - y0) / (y1 - y0)]));
}
function cinta(S, pts, ancho, { sale = .002, cerrada = false, fino = .07, escala = [1, 1] } = {}) { // línea de grosor constante
  const l = []; const n = pts.length; for (let i = 0; i < (cerrada ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], k = max(1, Math.ceil(Math.hypot((b[0] - a[0]) * escala[0], (b[1] - a[1]) * escala[1]) / fino)); for (let j = 0; j < k; j++) l.push([mezcla(a[0], b[0], j / k), mezcla(a[1], b[1], j / k)]); } if (!cerrada) l.push(pts.at(-1));
  const m = l.length, lados = l.map((p, i) => { const a = l[cerrada ? (i + m - 1) % m : max(0, i - 1)], b = l[cerrada ? (i + 1) % m : min(m - 1, i + 1)], dx = (b[0] - a[0]) * escala[0], dy = (b[1] - a[1]) * escala[1], d = Math.hypot(dx, dy) || 1, w = ancho / 2; return [[p[0] - dy / d * w / escala[0], p[1] + dx / d * w / escala[1]], [p[0] + dy / d * w / escala[0], p[1] - dx / d * w / escala[1]]]; });
  const tris = []; for (let i = 0; i < (cerrada ? m : m - 1); i++) { const [a, b] = lados[i], [c, d] = lados[(i + 1) % m]; tris.push([a, b, c], [b, d, c]); } return doblar(S, tris, sale);
}
function rejilla(filas, normales) { // une filas de puntos
  const p = filas.flat(2), idx = [], n = filas[0].length; for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  if (normales) g.setAttribute('normal', new THREE.Float32BufferAttribute(normales.flat(2), 3)); else g.computeVertexNormals(); return g;
}
function espejo(g) { // la misma pieza en el lado izquierdo
  const c = g.index ? g.toNonIndexed() : g.clone(); c.scale(-1, 1, 1); for (const a of Object.values(c.attributes)) { const n = a.itemSize, d = a.array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const p = (i + 1) * n + k, q = (i + 2) * n + k, t = d[p]; d[p] = d[q]; d[q] = t; } }
  return c;
}
const arcoRueda = (u0, r, y0, y1) => { // puntos del paso de rueda, del lado delantero (a la altura y0) al trasero (y1)
  const a0 = PI - Math.asin((y0 - R) / r), a1 = Math.asin((y1 - R) / r), l = []; for (let i = 0; i <= 28; i++) { const a = mezcla(a0, a1, i / 28); l.push([u0 + cos(a) * r, R + sin(a) * r]); } return l;
};

// Arista del pilar trasero: las normales de las dos caras se funden para que se vea redondeada, como la chapa
const zC = (y) => mezcla(C0[0], C1[0], (y - C0[1]) / (C1[1] - C0[1])), funde = (g, cara) => {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.sign(x) || 1, h = min(1, max(0, (y - C0[1]) / (C1[1] - C0[1]))), d = cara ? zC(y) - z : (1 - abs(x) / lateral(zC(y), y)[0]) * .7, w = .5 * (1 - paso(0, cara ? .13 : .06, d)); if (w <= 0) continue;
    const o = cara ? normal(trasera, .985, h, 0) : normal(lateral, zC(y) - .02, max(y, pie(1.6) + .01), 0); V.set(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(1 - w).add(W.set(o[0] * s, o[1], o[2]).multiplyScalar(w)).normalize(); n.setXYZ(i, V.x, V.y, V.z);
  } return g;
};

function rueda(mats) { // neumático 185/60 R14 y llanta de siete huecos
  const g = new THREE.Group(), T = (l) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), 32);
  const pon = (q, m, giro = -PI / 2) => { const o = new THREE.Mesh(q, m); o.rotation.z = giro; o.castShadow = true; g.add(o); return o; };
  pon(T([[.185, -.08], [.2, -.09], [.25, -.094], [.276, -.086], [.289, -.07], [R, -.045], [R, .045], [.289, .07], [.276, .086], [.25, .094], [.2, .09], [.185, .08]]), mats.goma);
  pon(T([[.0, .012], [.17, .012]]), mats.hueco);
  pon(T([[.17, .05], [.176, .062], [.182, .084], [.19, .088], [.193, .08], [.186, .06], [.17, -.08]]), mats.llanta);
  const s = new THREE.Shape(); s.absarc(0, 0, .178, 0, 2 * PI);
  for (let i = 0; i < 7; i++) { // huecos con forma de gota ancha, junto al borde
    const a = i / 7 * 2 * PI, l = redondo([[.080, 0], [.108, -.036], [.150, -.046], [.161, 0], [.150, .046], [.108, .036]], .020).map(([r, t]) => new THREE.Vector2(cos(a) * r - sin(a) * t, sin(a) * r + cos(a) * t)); s.holes.push(new THREE.Path(l.filter((_, k) => k % 2 === 0)));
  }
  const cara = new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .005, bevelSegments: 1, curveSegments: 14 }); cara.rotateY(PI / 2); cara.translate(.046, 0, 0); pon(cara, mats.llanta, 0);
  pon(T([[.0, .086], [.052, .084], [.064, .079], [.070, .068]]), mats.llanta); // buje liso con el óvalo en relieve
  const ov = new THREE.PlaneGeometry(.062, .027); ov.rotateY(PI / 2); ov.translate(.0868, 0, 0); pon(ov, mats.buje, 0);
  return g;
}

const rotulo = (w, h, pinta) => new THREE.MeshStandardMaterial({ roughness: .4, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: textura(lienzo(w, h, pinta), { repetir: false }) });
const ovalo = () => rotulo(256, 110, (g, w, h) => {
  const e = (k, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - k, h / 2 - k, 0, 0, 6.3); g.fill(); }; e(1, '#dfe3e6'); e(7, '#123a7c'); e(11, '#dfe3e6'); e(14, '#123a7c');
  g.fillStyle = '#f2f4f5'; g.font = 'italic 700 66px "Brush Script MT", "Segoe Script", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', w / 2, h / 2 + 3);
});

// Ópticas dibujadas: reflector con su bombilla, tallado del cristal y prismas de los pilotos
const lente = (map, brillo = 0, fuerza = 0) => new THREE.MeshPhysicalMaterial({ map, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide, ...(brillo && { emissive: brillo, emissiveIntensity: fuerza, emissiveMap: map }) });
const texFaro = () => textura(lienzo(512, 200, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#59656d'); f.addColorStop(.35, '#c9d3d8'); f.addColorStop(.6, '#8d999f'); f.addColorStop(1, '#4b555b'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  // reflector rectangular con destellos irregulares, como se ve tras un cristal tallado; la bombilla, templada
  const q0 = g.createRadialGradient(310, 90, 10, 310, 105, 190); q0.addColorStop(0, '#f4f6f4'); q0.addColorStop(.45, '#a7b2b7'); q0.addColorStop(1, 'rgba(60,72,80,.75)'); g.fillStyle = q0; g.fillRect(0, 0, w, h);
  const r = azar(33); for (let i = 0; i < 46; i++) { const x = 60 + r() * 430, y = 18 + r() * 165, a = 12 + r() * 38, t = r(); g.fillStyle = t < .22 ? 'rgba(240,196,130,.28)' : t < .62 ? 'rgba(255,255,255,.34)' : 'rgba(52,64,72,.17)'; g.beginPath(); g.ellipse(x, y, a, a * (.25 + r() * .35), (r() - .5) * .9, 0, 6.3); g.fill(); }
  const q = g.createRadialGradient(318, 104, 2, 318, 104, 46); q.addColorStop(0, '#fffbe9'); q.addColorStop(.4, 'rgba(255,226,164,.75)'); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 9) { g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(25,34,40,.20)'; g.fillRect(x + 4, 0, 3, h); }
  g.strokeStyle = 'rgba(20,24,28,.55)'; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
}), { repetir: false });
const texIntermitente = () => textura(lienzo(256, 160, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#d5d9da'); f.addColorStop(.5, '#f3f3ef'); f.addColorStop(1, '#aab1b4'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  const q = g.createRadialGradient(120, 84, 4, 120, 84, 52); q.addColorStop(0, 'rgba(240,150,60,.55)'); q.addColorStop(1, 'rgba(240,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 12) { g.fillStyle = 'rgba(70,80,86,.22)'; g.fillRect(x, 0, 4, h); }
}), { repetir: false });
const texPiloto = (a, b, bloques = 1) => textura(lienzo(512, 160, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, b); f.addColorStop(.5, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, y + 5, w, 2); }
  for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, 0, 3, h); }
  for (let i = 0; i < bloques && bloques > 1; i++) { const x = w * i / bloques, l = w / bloques, q = g.createRadialGradient(x + l / 2, h / 2, 6, x + l / 2, h / 2, l * .6); q.addColorStop(0, i === 1 ? 'rgba(255,120,105,.16)' : 'rgba(255,120,105,.34)'); q.addColorStop(1, 'rgba(50,0,0,.30)'); g.fillStyle = q; g.fillRect(x, 0, l, h); g.fillStyle = 'rgba(40,0,0,.45)'; g.fillRect(x - 2, 0, 4, h); } // antiniebla, freno y posición
  g.strokeStyle = 'rgba(40,0,0,.5)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
}), { repetir: false });

export function crearCoche(color = 0x6a7f9c) { // azul grisáceo metalizado; el plateado de la otra foto es 0xa4abb0
  const M = (c, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), dos = { side: THREE.DoubleSide };
  const mats = {
    pintura: new THREE.MeshPhysicalMaterial({ color, roughness: .58, metalness: .28, clearcoat: .7, clearcoatRoughness: .05, ...dos }), pliegue: M(new THREE.Color(color).multiplyScalar(.42), .5, .4, dos), brillo: M(new THREE.Color(color).lerp(new THREE.Color(0xffffff), .28), .35, .4, dos),
    vidrio: M(0x10191a, .04, .1, { transparent: true, opacity: .5, envMapIntensity: 1.6, ...dos }), negro: M(0x121416, .5, 0, dos), hueco: M(0x08090a, .95, 0, dos), junta: M(0x15181b, .8, 0, dos), plastico: M(0x24272a, .7, 0, dos),
    goma: M(0x161616, .92), llanta: M(0xd3d7da, .3, .55, dos), cromo: M(0xe4e6e8, .16, 1, dos), azul: M(0x123a7c, .3), tela: M(0x5d6468, .95), interior: M(0x33383c, .95, 0, { side: THREE.BackSide }),
    faro: M(0xdde4e8, .08, .6, { emissive: 0xfff4da, emissiveIntensity: .05, ...dos }), optica: lente(texFaro()), intermitente: lente(texIntermitente()), buje: rotulo(256, 110, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = 'rgba(95,100,105,.8)'; g.lineWidth = 5; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, 6.3); g.stroke(); g.font = 'italic 700 62px "Brush Script MT", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', w / 2, h / 2 + 3); }),
    piloto: lente(texPiloto('#7d090c', '#b81816', 3), 0xff2a18, .10), marcha: lente(texPiloto('#77756d', '#aaa79c')), panel: M(0x1a1e26, .38, .1, dos), ambar: lente(texPiloto('#b8500c', '#ee8424'), 0xff7a10, .08), repetidor: M(0xe8641a, .2, 0, dos),
  };
  const raiz = new THREE.Group(), caja = new THREE.Group(), lotes = new Map(); raiz.add(caja);
  const pon = (g, m) => { let q = g.index ? g.toNonIndexed() : g; if (q === g) q = g.clone(); if (!m.map) q.deleteAttribute('uv'); if (!lotes.has(m)) lotes.set(m, []); lotes.get(m).push(q); };
  const par = (g, m) => { pon(g, m); pon(espejo(g), m); }; // pieza en los dos lados
  const caj = (w, h, d, x, y, z, r = 0, gx = 0, gy = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.rotateX(gx); g.rotateY(gy); g.translate(x, y, z); return g; };
  const pegar = (m, w, h, S, a, b, sale = .004) => { // rótulo plano apoyado en la superficie
    const g = new THREE.PlaneGeometry(w, h), p = S(a, b, sale), n = new THREE.Vector3(...normal(S, a, b, 0)), o = new THREE.Object3D(); o.lookAt(n); g.applyQuaternion(o.quaternion); g.translate(...p); pon(g, m);
  };
  const L = LARGO, us = []; for (let i = 0; i <= 96; i++) us.push(L * i / 96);

  // --- carrocería baja ---
  const aD = arcoRueda(UD, RA, TD, .205), aT = arcoRueda(UT, RA, .205, TT), top = us.map(u => [u, borde(u).y]);
  const linea = (a, b, y) => { const l = []; for (let i = 0; i <= 14; i++) l.push([mezcla(a, b, i / 14), y]); return l; };
  par(panel(faja, [...linea(0, aD[0][0], TD + .002), ...aD.slice(1), ...aT.slice(0, -1), ...linea(aT.at(-1)[0], L, TT + .002), ...top.toReversed()], { fino: detalle }), mats.pintura);
  const pd = []; for (let y = TD; y > BD; y -= .035) pd.push([UD - sqrt(RA * RA - (y - R) ** 2), y]);
  const pt = []; for (let y = BT; y < TT; y += .035) pt.push([UT + sqrt(RA * RA - (y - R) ** 2), y]); pt.push([UT + sqrt(RA * RA - (TT - R) ** 2), TT]);
  par(panel(faja, [...linea(0, pd[0][0], TD - .004), ...pd.slice(1), ...linea(pd.at(-1)[0], 0, BD)], { fino: detalle, alza: .022 }), mats.pintura);
  par(panel(faja, [...linea(pt[0][0], L, BT), ...linea(L, pt.at(-1)[0], TT - .004), ...pt.slice(0, -1).reverse()], { fino: detalle, alza: .022 }), mats.pintura);
  const repisa = (a, b, y) => rejilla([-.001, .004].map((d, i) => linea(a, b, y + d).map(([u]) => faja(u, i ? y + .003 : y - .003)))); // cierra el escalón del paragolpes
  par(repisa(0, pd[0][0], TD), mats.negro); par(repisa(pt.at(-1)[0], L, TT), mats.pintura); par(cinta(faja, [[pt.at(-1)[0] + .01, TT + .007], [L, TT + .007]], .009, { sale: .007, fino: .03 }), mats.negro);
  // borde redondeado y tapas de capó y maletero
  const fi = [], fn = []; for (const u of us) { const { r, q, y } = borde(u), [, , nx, nz] = enPlanta(u), n0 = normal(faja, u, y, 0), n1 = normal(tapa, q[0], q[2], 0), f = [], g = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, c = cos(a), s = sin(a), n = [0, 1, 2].map(k => n0[k] * c + n1[k] * s), m = Math.hypot(...n); f.push([q[0] + nx * r * c, y + r * s, q[2] + nz * r * c]); g.push(n.map(v => v / m)); } fi.push(f); fn.push(g); }
  par(rejilla(fi, fn), mats.pintura);
  const orilla = us.map(u => borde(u).q), tapon = (l, z) => par(panel(tapa, [...l.map(q => [q[0], q[2]]), [0, z]], { fino: .1 }), mats.pintura);
  tapon(orilla.filter(q => q[2] < -.62), -.62); tapon(orilla.filter(q => q[2] > 1.54), 1.54);

  // --- habitáculo ---
  const enA = (h) => [mezcla(A0[0], A1[0], h), mezcla(A0[1], A1[1], h)], enC = (h) => [mezcla(C0[0], C1[0], h), mezcla(C0[1], C1[1], h)], hs = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
  const v1 = redondo([[-.545, .920], [.005, 1.279], [.13, 1.297], [.325, 1.301], [.285, .918]], .024), v2 = redondo([[.392, .921], [.436, 1.302], [.87, 1.297], [.955, 1.272], [1.205, .953]], .024);
  const techoL = [], ceja = []; for (let i = 0; i <= 24; i++) { const z = mezcla(A1[0], C1[0], i / 24); techoL.push([z, TECHO(z)]); } for (let i = 0; i <= 40; i++) { const z = mezcla(C0[0], A0[0], i / 40); ceja.push([z, pie(z) - .003]); }
  par(funde(panel(lateral, [...hs.slice(0, -1).map(enA), ...techoL, ...hs.slice(0, -1).reverse().map(enC), ...ceja], { huecos: [v1, v2], fino: .05 }), true), mats.pintura);
  for (const v of [v1, v2]) { par(panel(lateral, v, { sale: -.007 }), mats.vidrio); par(cinta(lateral, v, .02, { cerrada: true, sale: .0015 }), mats.negro); }
  par(panel(lateral, [[1.045, .947], [1.198, .955], [1.060, 1.135]], { sale: .001 }), mats.negro); // triángulo de la puerta trasera
  par(panel(lateral, [[-.535, .923], [-.40, .922], [-.40, 1.008]], { sale: .001 }), mats.negro);
  const techo = []; for (let i = 0; i <= 26; i++) { const f = []; for (let j = -16; j <= 16; j++) { const k = sin(j / 16 * PI / 2), c = 1 - abs(k) ** 2.2, t = i / 26, a = delantera(k, 1), b = trasera(k, 1), z = mezcla(a[2], b[2], t), ze = mezcla(A1[0], C1[0], t); f.push([k * anchoTecho(ze), TECHO(ze) + mezcla(.05, .058, sin(PI * t)) * c ** .62, z]); } techo.push(f); }
  pon(rejilla(techo), mats.pintura);
  const eL = [1.2, .55 * 1.5], lunaD = redondo([[-.885, .07], [-.87, .955], [.87, .955], [.885, .07]], .05), negroT = redondo([[-.885, .015], [-.935, .955], [.935, .955], [.885, .015]], .15), lunaT = redondo([[-.825, .075], [-.875, .90], [.875, .90], [.825, .075]], .12); // chart en k: 1 ≈ 0,7 m
  const todo = [[-.915, -.03], [-.915, 1], [.915, 1], [.915, -.03]], opL = { escala: eL, fino: .11 };
  pon(panel(delantera, todo, { ...opL, huecos: [lunaD] }), mats.negro); pon(panel(delantera, lunaD, opL), mats.vidrio);
  pon(panel(trasera, negroT, { ...opL, huecos: [lunaT] }), mats.negro); pon(funde(panel(trasera, [[-1.006, -.05], [-1.006, 1], [1.006, 1], [1.006, -.05]], { ...opL, fino: .05, huecos: [negroT] }), false), mats.pintura); pon(panel(trasera, lunaT, opL), mats.vidrio);
  for (const l of [-1, 1]) pon(panel(delantera, [[l * 1.006, -.03], [l * 1.006, 1], [l * .914, 1], [l * .914, -.03]], opL), mats.pintura); // canto pintado de los montantes
  // interior: bañera, salpicadero, asientos y volante
  pon(caj(1.42, .56, 1.95, 0, .60, .35), mats.interior); pon(caj(1.38, .2, .40, 0, .775, -.55, .05), mats.plastico); pon(caj(1.34, .05, .52, 0, .91, 1.33), mats.plastico); pon(caj(1.36, .5, .05, 0, .7, 1.1), mats.plastico);
  for (const x of [-.34, .34]) { pon(caj(.48, .14, .5, x, .47, .22, .05), mats.tela); pon(caj(.46, .62, .13, x, .77, .49, .055, .2), mats.tela); pon(caj(.27, .17, .09, x, 1.15, .565, .04, .15), mats.tela); pon(caj(.27, .13, .08, x, 1.05, 1.13, .035, .15), mats.tela); }
  pon(caj(1.25, .5, .13, 0, .75, 1.03, .05, .25), mats.tela);
  const vol = new THREE.TorusGeometry(.18, .014, 8, 28); vol.rotateX(-.4); vol.translate(-.34, .93, -.27); pon(vol, mats.negro); const eje = new THREE.CylinderGeometry(.03, .05, .25, 10); eje.rotateX(1.2); eje.translate(-.34, .89, -.36); pon(eje, mats.negro);
  pon(caj(.2, .055, .03, 0, 1.262, -.09, .012), mats.negro); // espejo interior

  // --- juntas, molduras y detalles del costado ---
  const z2u = (l) => l.map(([z, y]) => [U(z), y]), J = (l, a = .005) => par(cinta(faja, z2u(l), a, { sale: .0012 }), mats.junta);
  const onda = (l, n = 24) => new THREE.CatmullRomCurve3(l.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);
  J(onda([[-.69, .325], [-.715, .45], [-.712, .70], [-.68, .875]])); J(onda([[.325, .325], [.318, .60], [.342, .905]])); J(onda([[1.232, .925], [1.215, .80], [1.15, .70], [1.02, .615], [.93, .50], [.892, .40], [.885, .325]])); J([[-.69, .322], [.885, .322]], .006); J([[-.85, .275], [.93, .275]], .004);
  for (const [m, d, a] of [[mats.brillo, -.0045, .005], [mats.pliegue, 0, .0045]]) par(cinta(faja, z2u(onda([[-1.60, .690], [-1.2, .722], [-.7, .752], [.2, .770], [1.15, .787], [1.90, .803]], 40)).map(([u, y]) => [u, y + d]), a, { sale: .001 }), m); // nervio de la cintura, a la altura de las manillas
  par(cinta(lateral, [[-.645, .912], [-.045, 1.300], [.12, 1.315], [.5, 1.321], [.88, 1.314], [.985, 1.284], [1.238, .955]], .006, { sale: .0012 }), mats.junta); par(cinta(lateral, [[.342, .905], [.381, 1.318]], .006, { sale: .0012 }), mats.junta);
  for (const [a, b, ya, yb] of [[-.862, -.728, .552, .553], [-.70, .305, .553, .562], [.338, .965, .562, .570]]) { // moldura de las puertas: pintada, con los bordes oscuros
    const l = (d) => z2u([[a, ya + d], [b, yb + d]]); par(cinta(faja, l(0), .036, { sale: .007 }), mats.pintura); for (const d of [-.018, .006, .018]) par(cinta(faja, l(d), d === .006 ? .003 : .006, { sale: .0078 }), mats.junta); }
  for (const u0 of [UD, UT]) par(cinta(faja, arcoRueda(u0, RA + .002, .21, .21), .007, { sale: .001 }), mats.junta);
  for (const [z, y] of [[.165, .795], [1.085, .815]]) { const x = faja(U(z), y)[0]; par(caj(.022, .042, .155, x + .003, y, z, .009), mats.negro); par(caj(.03, .022, .11, x + .008, y - .003, z, .008), mats.plastico); }
  { const c = new THREE.CylinderGeometry(.012, .012, .008, 14); c.rotateZ(PI / 2); c.translate(faja(U(.185), .728)[0], .728, .185); par(c, mats.negro); }
  par(caj(.012, .028, .05, faja(U(-.80), .606)[0], .606, -.80, .004), mats.repetidor); // intermitente lateral
  par(caj(.17, .125, .10, .895, .968, -.43, .036, 0, .22), mats.pintura); par(caj(.10, .05, .06, .79, .938, -.445, .015), mats.negro); { const e = new THREE.PlaneGeometry(.14, .095); e.rotateY(.22); e.translate(.907, .968, -.377); par(e, mats.cromo); } // retrovisores
  { const u = U(1.71), y = .735, a = []; for (let i = 0; i < 28; i++) a.push([u + cos(i / 28 * 2 * PI) * .055, y + sin(i / 28 * 2 * PI) * .055]); pon(cinta(faja, a, .006, { cerrada: true, sale: .0015 }), mats.junta); pon(panel(faja, a.map(([p, q]) => [u + (p - u) * .55, y + (q - y) * .55]), { sale: .002, fino: .03 }), mats.junta); pon(panel(faja, a.map(([p, q]) => [u + (p - u) * .42, y + (q - y) * .42]), { sale: .003, fino: .03 }), mats.pintura); } // tapón de gasolina
  // capó y maletero: líneas de cierre
  const canal = (a, b, d) => orilla.filter(q => q[2] > a && q[2] < b).map(q => [q[0] - d, q[2]]);
  const cruza = (u) => { const q = borde(u).q; par(cinta(filete, [[u, -.02], [u, 1.02]], .006, { sale: .002, escala: [1, .045], fino: .008 }), mats.junta); return [q[0], q[2]]; };
  par(cinta(tapa, [cruza(.735), ...canal(-1.74, -.70, .03)], .006, { sale: .0015 }), mats.junta); par(cinta(faja, [[.70, .710], [.735, borde(.735).y]], .007, { sale: .003 }), mats.junta); par(cinta(tapa, [[0, -.845], [.35, -.825], [.70, -.745]], .03, { sale: .001 }), mats.negro);
  const uX = (x) => { let a = L - .95, b = L; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (faja(m, .78)[0] > x) a = m; else b = m; } return (a + b) / 2; }, corte = uX(.655); // x en la zaga → u
  par(cinta(tapa, [[.665, 1.60], [.660, 1.85], cruza(corte)], .008, { sale: .0015 }), mats.junta); par(cinta(faja, [[corte, borde(corte).y], [corte, .870]], .008, { sale: .003 }), mats.junta);

  // --- frontal ---
  const gota = onda([[.348, .580], [.362, .606], [.402, .648], [.46, .680], [.53, .694], [.62, .698]], 20), faro = [[.728, .580], [.728, .698], ...gota.toReversed()], inter = redondo([[.746, .586], [.746, .697], [.875, .691], [.905, .676], [.905, .592]], .014);
  par(panel(faja, faro, { sale: .006, fino: .035, uv: true }), mats.optica); par(cinta(faja, faro, .009, { cerrada: true, sale: .0065, fino: .04 }), mats.negro);
  par(panel(faja, inter, { sale: .006, fino: .03, uv: true }), mats.intermitente); par(cinta(faja, inter, .005, { cerrada: true, sale: .0065, fino: .04 }), mats.junta);
  // el corte del capó baja por el borde del faro hasta la parrilla, que es del color del coche con una ranura a cada lado del óvalo
  par(cinta(faja, [[0, .672], [.30, .671], [.352, .674], ...onda([[.375, .672], [.43, .690], [.52, .706], [.70, .710]], 10)], .008, { sale: .003 }), mats.junta); par(cinta(faja, [[0, .5755], [.352, .5755]], .010, { sale: .003 }), mats.hueco);
  const ranura = redondo([[.078, .606], [.078, .645], [.296, .645], [.272, .606]], .008); par(panel(faja, ranura, { sale: .003, fino: .05 }), mats.hueco); par(cinta(faja, ranura, .005, { cerrada: true, sale: .005 }), mats.pliegue); par(cinta(faja, [[.08, .626], [.283, .626]], .006, { sale: .006 }), mats.pintura);
  par(cinta(faja, [[0, .654], [.312, .653]], .004, { sale: .003 }), mats.brillo);
  const logo = ovalo(); pegar(logo, .125, .052, faja, 0, .626, .012);
  // paragolpes: línea doble, toma central con remates claros y faldón
  for (const [y, a, m] of [[.538, .006, mats.junta], [.524, .004, mats.pliegue]]) par(cinta(faja, [[0, y], [pd[1][0] - .012, y]], a, { sale: .003 }), m); par(cinta(faja, [[.655, .432], [pd[4][0] - .012, .432]], .004, { sale: .003 }), mats.pliegue);
  par(panel(faja, redondo([[-.02, .402], [-.02, .464], [.635, .464], [.635, .402]], .02), { sale: .003, fino: .04 }), mats.hueco); par(panel(faja, redondo([[.475, .410], [.475, .456], [.627, .456], [.627, .410]], .016), { sale: .006, fino: .04 }), mats.pliegue); par(cinta(faja, [[0, .435], [.475, .435]], .008, { sale: .007 }), mats.brillo); for (let i = 0; i < 4; i++) par(cinta(faja, [[.115 * (i + .5), .404], [.115 * (i + .5), .462]], .006, { sale: .006 }), mats.brillo);
  // --- zaga ---
  // piloto que dobla la esquina: rojo abajo; arriba, ámbar fuera y marcha atrás gris dentro
  const pi = uX(.478), pa = uX(.512), pm = uX(.592), eb = U(1.985), ea = U(2.035), corteP = .808, en = (y) => mezcla(eb, ea, (y - .690) / .178), den = (y) => mezcla(pi, pa, max(0, (y - .690) / .178) ** 2.2);
  const lado = (f, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const y = mezcla(a, b, i / n); return [f(y), y]; }), alt = .868;
  const rojo = [...lado(en, .690, corteP - .002), ...lado(den, corteP - .002, .690)], arriba = [[ea + .025, alt], [pa - .045, alt], [pa - .018, alt - .004], [pa - .004, alt - .016]];
  const ambar = [[en(corteP + .002), corteP + .002], [en(alt - .02), alt - .02], [ea + .008, alt - .006], arriba[0], [pm - .002, alt], [pm - .002, corteP + .002]], gris = [[pm + .002, corteP + .002], [pm + .002, alt], ...arriba.slice(1), ...lado(den, alt - .03, corteP + .002, 3)];
  for (const [l, m] of [[rojo, mats.piloto], [ambar, mats.ambar], [gris, mats.marcha]]) par(panel(faja, l, { sale: .009, fino: .035, uv: true }), m);
  const marco = [...lado(en, .690, alt - .02), [ea + .008, alt - .006], ...arriba, ...lado(den, alt - .03, .690)]; par(cinta(faja, marco, .009, { cerrada: true, sale: .0095, fino: .04 }), mats.negro); par(cinta(faja, [[en(corteP), corteP], [den(corteP), corteP]], .003, { sale: .0098, fino: .04 }), mats.negro);
  par(cinta(faja, [[pi, .684], [pi, TT + .01]], .007, { sale: .003 }), mats.junta); par(cinta(faja, [[eb - .012, .686], [pi, .686]], .004, { sale: .003 }), mats.pliegue);
  // panel negro entre pilotos, con el hueco de la matrícula algo más bajo
  par(panel(faja, [...lado(den, .686, .838, 8), [L, .838], [L, .660], [L - .285, .660], [L - .315, .686]], { sale: .003, fino: .05 }), mats.panel);
  par(cinta(faja, [[L, .666], [L - .283, .666], [L - .312, .692], [L - .312, .828], [L, .828]], .004, { sale: .0045 }), mats.hueco);
  for (const [y, a, m] of [[.553, .009, mats.junta], [.546, .003, mats.brillo], [.455, .006, mats.pliegue]]) { const k = UT + sqrt(RA * RA - (y - R) ** 2); par(cinta(faja, [[k + .012, y], [L, y]], a, { sale: .003 }), m); }
  pon(caj(.085, .016, .03, 0, .624, faja(L, .60)[2] - .016, .006), mats.negro); // tapa del enganche
  const efi = rotulo(128, 48, (g, w, h) => { g.fillStyle = '#8f979c'; g.font = '700 38px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EFI', w / 2, h / 2 + 3); }); pegar(efi, .062, .023, faja, uX(.418), .712, .006);
  const placa = rotulo(512, 110, (g, w, h) => { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#111'; g.font = '700 88px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ZA 1000 LS', w / 2, h / 2 + 8); });
  pegar(placa, .52, .11, faja, L, .748, .014); pegar(placa, .5, .107, faja, 0, .338, .014); pegar(logo, .112, .049, faja, uX(.545), .913, .006);
  const letras = rotulo(768, 110, (g, w, h) => { g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [c, d] of [['rgba(225,230,234,.9)', 5], ['#1b2230', 0]]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = d; const t = (x, y, q) => d ? g.strokeText(q, x, y) : g.fillText(q, x, y); g.font = '800 82px Overpass, sans-serif'; t(10, h / 2 + 7, 'ORION'); t(318, h / 2 + 7, '1.6'); g.font = 'italic 700 92px "Brush Script MT", cursive'; t(480, h / 2 + 2, 'Ghia'); } }); pegar(letras, .40, .0573, faja, 2 * L - uX(.405), .915, .006);
  pon(caj(.042, .052, .016, 0, .852, faja(L, .852)[2] + .004, .007), mats.negro); { const c = new THREE.CylinderGeometry(.012, .012, .012, 16); c.rotateX(PI / 2); c.translate(0, .858, faja(L, .858)[2] + .012); pon(c, mats.cromo); } // cerradura
  // limpiaparabrisas, antena, escape y bajos
  const palo = (S, a, b, w, sale) => pon(cinta(S, [a, b], w, { sale, escala: [.7, .8] }), mats.negro);
  palo(delantera, [-.62, .02], [.05, .085], .014, .012); palo(delantera, [.05, .02], [.72, .085], .014, .012); palo(trasera, [-.02, .035], [-.40, .085], .022, .014); palo(trasera, [-.18, .045], [-.80, .10], .013, .018);
  { const a = new THREE.CylinderGeometry(.0018, .003, .36, 6); a.translate(0, .18, 0); a.rotateX(.95); a.translate(0, 1.385, .02); pon(a, mats.negro); const e = new THREE.CylinderGeometry(.02, .02, .2, 14, 1, true); e.rotateX(PI / 2); e.translate(-.42, .285, 2.05); pon(e, mats.llanta); }
  pon(caj(1.3, .10, 3.6, 0, .335, .05), mats.hueco); pon(caj(1.46, .06, 1.6, 0, .24, .04), mats.hueco); pon(caj(1.0, .3, 3.9, 0, .5, .08), mats.hueco);
  for (const e of [EJE_D, EJE_T]) { const c = new THREE.CylinderGeometry(RA + .012, RA + .012, .36, 28, 1, true, 0, PI); c.rotateZ(PI / 2); c.translate(.635, R, e); par(c, mats.hueco); const h = new THREE.RingGeometry(RA - .002, RA + .05, 32, 1, 0, PI); h.rotateY(PI / 2); h.translate(.80, R, e); par(h, mats.hueco); par(caj(.02, .5, .74, .5, .42, e), mats.hueco); }

  for (const [m, l] of lotes) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = m !== mats.vidrio; o.renderOrder = m === mats.vidrio ? 2 : 0; caja.add(o); }

  const atras = -COCHE.a - EJE_D; caja.position.z = atras; // la física gira en torno al centro de gravedad, que va adelantado
  const ruedas = [[-1, EJE_D], [1, EJE_D], [-1, EJE_T], [1, EJE_T]].map(([l, z]) => { const p = new THREE.Group(), r = rueda(mats), g = new THREE.Group(); if (l < 0) r.rotation.y = PI; g.add(r); p.add(g); p.position.set(l * VIA, R, z + atras); raiz.add(p); return { p, r: g, l, del: z < 0 }; });
  // sombra de contacto: oscurece el asfalto bajo el coche
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, map: textura(lienzo(128, 256, (g) => { g.filter = 'blur(13px)'; g.fillStyle = 'rgba(8,9,12,.85)'; g.fillRect(27, 34, 74, 188); }), { repetir: false }) }));
  mancha.rotation.x = -PI / 2; mancha.position.set(0, .035, .09 + atras); raiz.add(mancha);
  return { raiz, caja, mats, ruedas,
    actualizar(f, alfa = 1) {
      raiz.position.set(f.x, f.y + .03, f.z); raiz.rotation.set(0, 0, 0); raiz.rotation.order = 'YXZ';
      raiz.rotation.y = f.rumbo; raiz.rotation.x = this.px = mezcla(this.px ?? f.pend, f.pend, alfa); raiz.rotation.z = this.pz = mezcla(this.pz ?? -f.peralte, -f.peralte, alfa);
      caja.rotation.x = f.cabeceo; caja.rotation.z = f.balanceo; caja.position.y = -.02 - abs(f.balanceo) * .1;
      for (const w of ruedas) { w.p.rotation.y = w.del ? f.volante : 0; w.r.rotation.x = -f.rodado * COCHE.rueda / R; }
      mats.piloto.emissiveIntensity = f.freno > .05 ? 2.6 : .10;
    } };
}

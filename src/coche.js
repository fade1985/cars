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
const TD = .570, TT = .628, BD = .235, BT = .335; // borde superior e inferior de los paragolpes
const escalon = (y0, a, b) => { const f = suave(a), g = suave(b); return (y) => y <= y0 ? f(y) : g(y); };
const hundeD = escalon(TD, [[.20, .060], [.236, .033], [.246, .026], [.262, .024], [.276, .027], [.30, .034], [.335, .030], [.375, .013], [.41, .002], [.44, 0], [.53, .002], [.552, .006], [TD, .018]], [[TD, .046], [.63, .054], [.70, .070], [.80, .13]]);
const hundeT = escalon(TT, [[.33, .046], [.35, .034], [.38, .034], [.41, .036], [.44, .018], [.47, .003], [.52, 0], [.59, .002], [.612, .008], [TT, .022]], [[TT, .056], [.70, .060], [.88, .070], [1, .090]]);
const hundeL = (y) => .05 * max(0, (y - .60) / .35) ** 2 + .06 * max(0, (.48 - y) / .28) ** 2;
function faja(u, y, sale = 0) {
  const [x, z, nx, nz] = enPlanta(u), d = paso(.35, .92, -nz), t = paso(.35, .92, nz);
  let h = hundeL(y) * (1 - d - t) + hundeD(y) * d + hundeT(y) * t;
  for (const e of [UD, UT]) h -= .013 * cos(PI / 2 * min(1, abs(Math.hypot(u - e, y - R) - RA) / .16)) ** 2; // aletas marcadas, sin arista en el borde para que no quiebre el reflejo
  const v = abs(LARGO - u); if (v < 1.25 && y > TT) h += paso(TT, TT + .03, y) * (v < .75 ? .017 * cos(PI * v / .75) - .003 : -.020 * (1 - paso(.75, 1.25, v))); // por encima del paragolpes la zaga es más plana y las esquinas más cuadradas
  h -= sale; return [x - nx * h, y, z - nz * h];
}
const alto = suave([[-2, .690], [-1.85, .732], [-1.6, .785], [-1.3, .840], [-.8, .902], [-.3, .899], [.3, .896], [.9, .910], [1.25, .930], [1.55, .948], [1.95, .953], [2.2, .938]]);
const nervio = (x, z) => .0045 * (1 - paso(.47, .56, abs(x) + .05 * paso(-1.1, -1.8, z))) * paso(-1.88, -1.70, z) * (1 - paso(-1.02, -.90, z)); // el centro del capó va algo realzado
const tapa = (x, z, sale = 0) => [x, alto(z) + nervio(x, z) + (z < 0 ? .034 : .02) * (1 - (x / .78) ** 2) + sale, z];
const canto = (u) => { const nz = enPlanta(u)[3], z = enPlanta(u)[1]; return mezcla(z < -.75 ? mezcla(.034, .045, paso(-1.7, -1.2, z)) : z < 1.6 ? mezcla(.045, .026, paso(-.75, -.5, z)) + .036 * paso(.95, 1.5, z) : mezcla(.062, .045, paso(1.6, 1.9, z)), nz < 0 ? .022 : .03, paso(.35, .95, abs(nz))); }; // radio del borde
const borde = (u) => { const r = canto(u), [, , nx, nz] = enPlanta(u); let y = .9, q; for (let i = 0; i < 5; i++) { const p = faja(u, y - r); q = [p[0] - nx * r, 0, p[2] - nz * r]; y = tapa(q[0], q[2])[1]; } q[1] = y; return { r, q, y: y - r }; };
const filete = (u, t, sale = 0) => { const { r, q, y } = borde(u), [, , nx, nz] = enPlanta(u), a = t * PI / 2; return [q[0] + nx * (r + sale) * cos(a), y + (r + sale) * sin(a), q[2] + nz * (r + sale) * cos(a)]; };

// Habitáculo: montante delantero y trasero como rectas en (z, y)
const TECHO = suave([[-.04, 1.318], [.18, 1.336], [.5, 1.343], [.85, 1.339], [1.055, 1.329]]);
const A0 = [-.74, .895], A1 = [-.04, 1.318], C0 = [1.56, .965], C1 = [1.055, 1.329];
const [hombro, pie] = (() => { // arranque del habitáculo, a media vuelta del borde redondeado, para que no quede arista
  const a = [], b = []; for (let z = -1; z <= 1.8; z += .05) { const { r, q, y } = borde(U(z)), t = mezcla(.36, 1.35, paso(1.37, 1.56, z)); a.push([z, q[0] + r * cos(t) + .001]); b.push([z, y + r * sin(t)]); } return [recta(a), recta(b)]; })();
const anchoTecho = suave([[-.04, .570], [.5, .590], [1.055, .566]]);
function lateral(z, y, sale = 0) { const b = pie(z), h = (y - b) / (TECHO(z) - b); return [mezcla(hombro(z), anchoTecho(z), h) + .016 * sin(PI * min(1, max(0, h))) + sale, y, z]; }
const luna = (P0, P1, dy, dz0, dz1) => (k, h, sale = 0) => { // k = -1…1 de lado a lado, h = 0…1 de abajo arriba
  const y = mezcla(P0[1], P1[1], h), z = mezcla(P0[0], P1[0], h), x = lateral(z, y)[0], c = 1 - abs(k) ** 2.2, s = Math.sign(dz0);
  return [x * k, y + dy(h) * c + sale * .85, z + mezcla(dz0, dz1, h) * c + s * sin(PI * h) * .012 + s * sale * .5];
};
const delantera = luna(A0, A1, (h) => mezcla(.035, .05, h), -.13, -.09), trasera = luna(C0, C1, (h) => mezcla(.02, .05, h), .07, .05);

const detalle = (u) => { const n = abs(enPlanta(u)[3]), a = min(abs(u - UD), abs(u - UT)); return n > .1 && n < .99 ? .035 : a < .55 ? .025 : .12; }; // malla más fina en esquinas y aletas

// ---------- piezas ----------
const e3 = 1e-3, V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3();
function normal(S, a, b, sale) {
  const p = S(a, b, sale); V.fromArray(S(a + e3, b, sale)).sub(W.fromArray(S(a - e3, b, sale))); Q.fromArray(S(a, b + e3, sale)).sub(W.fromArray(S(a, b - e3, sale)));
  V.cross(Q).normalize(); if (V.x * p[0] + V.y * (p[1] - .6) + V.z * (p[2] - .1) * .6 < 0) V.negate(); return [V.x, V.y, V.z];
}
function doblar(S, tris, sale, uv) { // triángulos planos [(a, b) x 3] → malla sobre la superficie
  const pos = [], nor = [], tex = [], hechos = new Map(); // cada vértice lo comparten unos seis triángulos: se calcula una vez
  const punto = ([a, b]) => { const k = Math.round(a * 1e6) * 1e8 + Math.round(b * 1e6); let v = hechos.get(k); if (!v) hechos.set(k, v = [S(a, b, sale), normal(S, a, b, sale)]); return v; };
  for (const t of tris) {
    const v = t.map(punto), p = v.map(q => q[0]), n = v.map(q => q[1]);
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
function panel(S, pts, { sale = 0, huecos = [], fino = .09, alza = 0, escala = [1, 1], uv = false, surcos = [] } = {}) {
  const v2 = (l) => l.map(p => new THREE.Vector2(...p)), c = v2(pts), hs = huecos.map(v2); if (THREE.ShapeUtils.isClockWise(c)) c.reverse(); for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const todos = [...c, ...hs.flat()].map(p => [p.x, p.y]), paso = typeof fino === 'function' ? fino : () => fino / escala[0];
  let piezas = THREE.ShapeUtils.triangulateShape(c, hs).map(t => t.map(i => todos[i])); // y ahora se cortan con una cuadrícula: los bordes comunes se cortan igual, sin grietas
  const corta = (k, v) => { const o = []; for (const p of piezas) { const m = [[], []]; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = a[k] - v, db = b[k] - v; if (da <= 1e-7) m[0].push(a); if (da >= -1e-7) m[1].push(a); if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db), q = [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t)]; q[k] = v; m[0].push(q); m[1].push(q); } }); for (const q of m) if (q.length > 2 && q.some(a => abs(a[k] - v) > 1e-6)) o.push(q); } piezas = o; };
  const [x0, x1] = [min, max].map(f => f(...pts.map(p => p[0]))), [y0, y1] = [min, max].map(f => f(...pts.map(p => p[1]))), dy = (alza || (typeof fino === 'function' ? .07 : fino)) / escala[1];
  for (let x = x0 + paso(x0); x < x1; x += paso(x)) corta(0, x); for (let y = y0 + dy; y < y1; y += dy) corta(1, y);
  piezas = coser(abrir(piezas, surcos)); const tris = []; for (const q of piezas) for (let i = 1; i < q.length - 1; i++) tris.push([q[0], q[i], q[i + 1]]);
  return doblar(S, tris, sale, uv && (([a, b]) => [(a - x0) / (x1 - x0), (b - y0) / (y1 - y0)]));
}
function tira(pts, ancho, cerrada, fino, escala) { // los dos bordes de una línea de grosor constante
  const l = []; const n = pts.length; for (let i = 0; i < (cerrada ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], k = max(1, Math.ceil(Math.hypot((b[0] - a[0]) * escala[0], (b[1] - a[1]) * escala[1]) / fino)); for (let j = 0; j < k; j++) l.push([mezcla(a[0], b[0], j / k), mezcla(a[1], b[1], j / k)]); } if (!cerrada) l.push(pts.at(-1));
  const m = l.length; return l.map((p, i) => { const a = l[cerrada ? (i + m - 1) % m : max(0, i - 1)], b = l[cerrada ? (i + 1) % m : min(m - 1, i + 1)], dx = (b[0] - a[0]) * escala[0], dy = (b[1] - a[1]) * escala[1], d = Math.hypot(dx, dy) || 1, w = ancho / 2; return [[p[0] - dy / d * w / escala[0], p[1] + dx / d * w / escala[1]], [p[0] + dy / d * w / escala[0], p[1] - dx / d * w / escala[1]]]; });
}
function cinta(S, pts, ancho, { sale = .002, cerrada = false, fino = .07, escala = [1, 1], surcos = [] } = {}) { // línea de grosor constante
  const lados = tira(pts, ancho, cerrada, fino, escala), m = lados.length, piezas = []; for (let i = 0; i < (cerrada ? m : m - 1); i++) { const [a, b] = lados[i], [c, d] = lados[(i + 1) % m]; piezas.push([a, b, c], [b, d, c]); }
  const tris = []; for (const q of abrir(piezas, surcos)) for (let i = 1; i < q.length - 1; i++) tris.push([q[0], q[i], q[i + 1]]); return doblar(S, tris, sale);
}
// Juntas de la carrocería: la chapa se corta de verdad por donde pasa la junta y en el corte se mete un canal con los labios matados
function abrir(piezas, surcos) { // quita de unas piezas convexas lo que cae dentro de los surcos
  const toca = (p, x0, x1, y0, y1) => { let a = 0, b = 0, c = 0, d = 0; for (const v of p) { if (v[0] > x0) a = 1; if (v[0] < x1) b = 1; if (v[1] > y0) c = 1; if (v[1] < y1) d = 1; } return a && b && c && d; };
  for (const lados of surcos) { const T = lados.flat(), A = T.map(p => p[0]), B = T.map(p => p[1]), caja = [min(...A), max(...A), min(...B), max(...B)], lejos = piezas.filter(p => !toca(p, ...caja)); piezas = piezas.filter(p => toca(p, ...caja)); for (let i = 1; i < lados.length; i++) {
    const [a, b] = lados[i - 1], [c, d] = lados[i], Q = [a, b, d, c], X = Q.map(p => p[0]), Y = Q.map(p => p[1]), x0 = min(...X), x1 = max(...X), y0 = min(...Y), y1 = max(...Y);
    let area = 0; Q.forEach((p, k) => { const q = Q[(k + 1) % 4]; area += p[0] * q[1] - q[0] * p[1]; }); const giro = Math.sign(area), o = [];
    for (const p of piezas) {
      if (!toca(p, x0, x1, y0, y1)) { o.push(p); continue; }
      let resto = p; const fuera = [];
      for (let k = 0; k < 4 && resto.length; k++) {
        const e = Q[k], g = Q[(k + 1) % 4], l = Math.hypot(g[0] - e[0], g[1] - e[1]); if (l < 1e-9) continue;
        const den = [], ext = [], h = resto.map(v => giro * ((g[0] - e[0]) * (v[1] - e[1]) - (g[1] - e[1]) * (v[0] - e[0])) / l);
        resto.forEach((v, n) => { const w = (n + 1) % resto.length, u = h[n], t = h[w]; if (u >= -1e-7) den.push(v); if (u <= 1e-7) ext.push(v); if ((u > 1e-7 && t < -1e-7) || (u < -1e-7 && t > 1e-7)) { const f = u / (u - t), q = [mezcla(v[0], resto[w][0], f), mezcla(v[1], resto[w][1], f)]; den.push(q); ext.push(q); } });
        if (h.some(u => u < -1e-7) && ext.length > 2) fuera.push(ext); resto = h.some(u => u > 1e-7) && den.length > 2 ? den : [];
      }
      if (resto.length) o.push(...fuera); else o.push(p);
    } piezas = o;
  } piezas.push(...lejos); } return piezas;
}
function coser(piezas) { // si el vértice de una pieza cae en mitad del borde de otra, se añade también a esa: al doblar la chapa, si no, se abriría una grieta
  const C = .02, celdas = new Map(), vistos = new Set(), clave = (i, j) => i * 1e5 + j;
  for (const p of piezas) for (const v of p) { const k = Math.round(v[0] * 1e6) * 1e8 + Math.round(v[1] * 1e6); if (vistos.has(k)) continue; vistos.add(k); const c = clave(Math.floor(v[0] / C), Math.floor(v[1] / C)); if (!celdas.has(c)) celdas.set(c, []); celdas.get(c).push(v); }
  return piezas.map(p => { const o = []; p.forEach((a, n) => {
    const b = p[(n + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), en = []; o.push(a); if (l < 1e-6) return;
    const E = 1e-6, i1 = Math.floor((max(a[0], b[0]) + E) / C), j0 = Math.floor((min(a[1], b[1]) - E) / C), j1 = Math.floor((max(a[1], b[1]) + E) / C);
    for (let i = Math.floor((min(a[0], b[0]) - E) / C); i <= i1; i++) for (let j = j0; j <= j1; j++) for (const v of celdas.get(clave(i, j)) || []) { const u = v[0] - a[0], w = v[1] - a[1], t = (u * dx + w * dy) / l; if (t > 2e-6 && t < l - 2e-6 && abs(u * dy - w * dx) / l < 1e-6) en.push([t, v]); }
    en.sort((q, w) => q[0] - w[0]); for (const [, v] of en) o.push(v);
  }); return o; });
}
const canales = (S, lados) => { // [labios, paredes, fondo]
  const fila = (t, sale) => lados.map(([p, q]) => S(mezcla(p[0], q[0], t), mezcla(p[1], q[1], t), sale)), L = .2, P = [[0, 0], [L, -.0016], [L + .03, -.011], [1 - L - .03, -.011], [1 - L, -.0016], [1, 0]].map(([t, h]) => fila(t, h));
  return [[rejilla([P[0], P[1]]), rejilla([P[4], P[5]])], [rejilla([P[1], P[2]]), rejilla([P[3], P[4]])], [rejilla([P[2], P[3]])]];
};
function rejilla(filas, normales) { // une filas de puntos
  const p = filas.flat(2), idx = [], n = filas[0].length; for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  if (!normales) { g.computeVertexNormals(); return g; }
  const nor = normales.flat(2), e = (l, i, v) => v.fromArray(l, i * 3); // cada cara mira hacia donde dicen sus normales; del revés se iluminaría por dentro
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = idx.slice(i, i + 3); e(p, b, V).sub(e(p, a, W)); Q.fromArray(p, c * 3).sub(W); V.cross(Q); if (V.dot(e(nor, a, W)) < 0) { idx[i + 1] = c; idx[i + 2] = b; } }
  g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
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
    const o = cara ? normal(trasera, .985, h, 0) : normal(lateral, zC(y) - .02, max(y, pie(1.52) + .01), 0); V.set(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(1 - w).add(W.set(o[0] * s, o[1], o[2]).multiplyScalar(w)).normalize(); n.setXYZ(i, V.x, V.y, V.z);
  } return g;
};

let caraHecha; // la cara es una superficie continua: un disco abombado que se levanta en un reborde alrededor de cada ventana
function caraLlanta() {
  if (caraHecha) return caraHecha;
  const gira = (l, a) => l.map(([x, y]) => [cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y]), claro = (l, q) => redondo(l, q).filter((_, k) => k % 6 !== 5), S7 = 2 * PI / 7, A = (i) => PI / 2 + i * S7;
  const ventana = claro([[.100, -.032], [.100, .032], [.154, .0265], [.154, -.0265]], .013), tri = claro([[.129, 0], [.1695 * cos(.20), .1695 * sin(.20)], [.1735, 0], [.1695 * cos(.20), -.1695 * sin(.20)]], .009);
  const lejos = (x, y) => { let m = 1; for (let i = 0; i < ventana.length; i++) { const [a, b] = ventana[i], [c, d] = ventana[(i + 1) % ventana.length], u = c - a, v = d - b, t = min(1, max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); m = min(m, Math.hypot(x - a - u * t, y - b - v * t)); } return m; };
  const alt = (x, y) => { const q = Math.hypot(x, y), a = Math.atan2(y, x) - PI / 2, g = a - Math.round(a / S7) * S7; return .060 + .010 * (1 - paso(.07, .165, q)) - .006 * paso(.150, .178, q) + .0085 * (1 - paso(.004, .021, lejos(q * cos(g), q * sin(g)))); };
  const F = (x, y, sale = 0) => [10 + alt(x, y) + sale, y, -x], aro = Array.from({ length: 72 }, (_, i) => [cos(i / 36 * PI) * .1785, sin(i / 36 * PI) * .1785]), huecos = [], g = [];
  for (let i = 0; i < 7; i++) for (const [h, a] of [[ventana, A(i)], [tri, A(i + .5)]]) {
    const c = h.reduce((m, p) => [m[0] + p[0] / h.length, m[1] + p[1] / h.length], [0, 0]), l = (d) => { const o = gira(h.map(([x, y]) => { const u = c[0] - x, v = c[1] - y, k = d / Math.hypot(u, v); return [x + u * k, y + v * k]; }), a); return [...o, o[0]]; };
    huecos.push(l(0).slice(0, -1)); const b = l(0), z = b.map(([x, y]) => alt(x, y)), fila = (d, baja) => l(d).map(([x, y], n) => [10 + z[n] - baja, y, -x]); g.push(rejilla([fila(0, 0), fila(.0009, .0004), fila(.0019, .0016), fila(.0025, .004), fila(.0035, .034)]).toNonIndexed());
  }
  const cara = panel(F, aro, { fino: .006, huecos }); g.forEach(q => q.deleteAttribute('uv')); return caraHecha = mergeGeometries([cara, ...g]).translate(-10, 0, 0);
}
function rueda(mats, delante) { // neumático 185/60 R14 y llanta de siete ventanas con marco y siete huecos triangulares junto al aro
  const g = new THREE.Group(), T = (l, n = 48) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), n);
  const pon = (q, m, giro = -PI / 2) => { const o = new THREE.Mesh(q, m); o.rotation.z = giro; o.castShadow = true; g.add(o); return o; };
  const surco = (x) => [[R, x - .005], [R - .007, x - .003], [R - .007, x + .003], [R, x + .005]]; // canales del dibujo
  pon(T([[.185, -.08], [.2, -.09], [.25, -.094], [.276, -.086], [.287, -.074], [R - .001, -.066]]), mats.goma); pon(T([[R - .001, .066], [.287, .074], [.276, .086], [.268, .0895], [.266, .0885], [.25, .094], [.215, .0925], [.2, .09], [.192, .084]]), mats.goma);
  pon(T([[R - .001, -.066], ...[-.040, -.014, .014, .040].flatMap(surco), [R - .001, .066]], 64), mats.banda);
  pon(T([[.250, .0948], [.232, .0944], [.212, .0932]]), mats.flanco);
  pon(T([[.0, .004], [.182, .004]]), mats.hueco);
  if (delante) { pon(T([[.05, .032], [.118, .032], [.120, .030], [.120, .012], [.05, .012]]), mats.disco); } else pon(T([[0, .030], [.098, .030], [.104, .024], [.104, .004]]), mats.tambor);
  pon(T([[.171, .058], [.177, .066], [.181, .084], [.187, .0885], [.194, .088], [.197, .083], [.192, .072], [.184, .058], [.176, .03], [.176, -.08]], 64), mats.llanta);
  pon(caraLlanta(), mats.llanta, 0);
  pon(T([[.0, .0835], [.040, .083], [.062, .081], [.069, .0785], [.071, .074]]), mats.llanta); pon(T([[.071, .0752], [.0745, .0752]]), mats.junta); // tapa lisa del buje y su ranura
  const ov = new THREE.PlaneGeometry(.066, .029); ov.rotateY(PI / 2); ov.translate(.0842, 0, 0); pon(ov, mats.buje, 0);
  return g;
}

const rotulo = (w, h, pinta) => new THREE.MeshStandardMaterial({ roughness: .4, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: textura(lienzo(w, h, pinta), { repetir: false }) });
const ovalo = () => rotulo(256, 110, (g, w, h) => {
  const e = (k, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - k, h / 2 - k, 0, 0, 6.3); g.fill(); }; e(1, '#dfe3e6'); e(7, '#123a7c'); e(11, '#dfe3e6'); e(14, '#123a7c');
  g.fillStyle = '#f2f4f5'; g.font = 'italic 700 66px "Brush Script MT", "Segoe Script", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', w / 2, h / 2 + 3);
});

// Ópticas: tallado del cristal de los faros y prismas de los pilotos
const lente = (map, brillo = 0, fuerza = 0) => new THREE.MeshPhysicalMaterial({ map, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide, ...(brillo && { emissive: brillo, emissiveIntensity: fuerza, emissiveMap: map }) });
const texEstrias = (n, claro, oscuro) => textura(lienzo(512, 64, (g, w, h) => { // tallado vertical del cristal, casi transparente
  for (let i = 0; i < n; i++) { const x = i * w / n, l = w / n, f = g.createLinearGradient(x, 0, x + l, 0); f.addColorStop(0, oscuro); f.addColorStop(.35, claro); f.addColorStop(.7, 'rgba(255,255,255,.04)'); f.addColorStop(1, oscuro); g.fillStyle = f; g.fillRect(x, 0, l + 1, h); }
}), { repetir: false });
const cristal = (map) => new THREE.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide });
const texPiloto = (a, b, bloques = 1) => textura(lienzo(512, 160, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, b); f.addColorStop(.5, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, y + 5, w, 2); }
  for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, 0, 3, h); }
  for (let i = 0; i < bloques && bloques > 1; i++) { const x = w * i / bloques, l = w / bloques, q = g.createRadialGradient(x + l / 2, h / 2, 6, x + l / 2, h / 2, l * .6); q.addColorStop(0, i === 1 ? 'rgba(255,120,105,.16)' : 'rgba(255,120,105,.34)'); q.addColorStop(1, 'rgba(50,0,0,.30)'); g.fillStyle = q; g.fillRect(x, 0, l, h); g.fillStyle = 'rgba(40,0,0,.45)'; g.fillRect(x - 2, 0, 4, h); } // antiniebla, freno y posición
  g.strokeStyle = 'rgba(40,0,0,.5)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
}), { repetir: false });

const tinte = (color, opacity) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide }); // plástico de los pilotos

export function crearCoche(color = 0x6a7f9c) { // los colores que se pueden elegir están en garaje.js
  const M = (c, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), dos = { side: THREE.DoubleSide };
  const mats = {
    pintura: new THREE.MeshPhysicalMaterial({ color, roughness: .45, metalness: .45, clearcoat: 1, clearcoatRoughness: .03, ...dos }), hondo: M(color, .6, .2, { envMapIntensity: .4, ...dos }), pliegue: M(new THREE.Color(color).multiplyScalar(.42), .5, .4, dos), brillo: M(new THREE.Color(color).lerp(new THREE.Color(0xffffff), .28), .35, .4, dos),
    vidrio: M(0x10191a, .04, .1, { transparent: true, opacity: .5, envMapIntensity: 1.6, ...dos }), negro: M(0x121416, .5, 0, dos), hueco: M(0x08090a, .95, 0, { envMapIntensity: .15, ...dos }), junta: M(0x15181b, .8, 0, dos), plastico: M(0x24272a, .7, 0, dos),
    goma: M(0x161616, .86), banda: M(0xffffff, .95, 0, { map: textura(lienzo(1024, 128, (g, w, h) => { // tacos del dibujo
      g.fillStyle = '#171717'; g.fillRect(0, 0, w, h); g.strokeStyle = '#040404'; g.lineWidth = 3; for (let i = 0; i < 64; i++) { const x = i * w / 64; for (const [a, b, d] of [[0, .2, 6], [.24, .4, -5], [.44, .58, 5], [.62, .78, -5], [.82, 1, 6]]) { g.beginPath(); g.moveTo(x, a * h); g.lineTo(x + d, b * h); g.stroke(); } }
    })) }), flanco: M(0xffffff, .8, 0, { transparent: true, map: textura(lienzo(2048, 64, (g, w, h) => { g.fillStyle = 'rgba(92,92,92,.75)'; g.textBaseline = 'middle'; g.font = '700 44px Overpass, sans-serif'; for (const x of [0, w / 2]) { g.fillText('SANABRIA', x + 60, h / 2 + 3); g.font = '600 30px Overpass, sans-serif'; g.fillText('185/60 R14  82H', x + 480, h / 2 + 3); g.font = '700 44px Overpass, sans-serif'; } })) }),
    celdaR: M(0x5a0a0c, .4, 0, dos), celdaA: M(0x9a4a10, .4, 0, dos), celdaG: M(0x8c8a84, .4, 0, dos), rojoC: tinte(0xd01518, .42), ambarC: tinte(0xf08422, .38), grisC: tinte(0xd8d8d4, .22),
    disco: M(0x9a9ea1, .35, .85, dos), tambor: M(0x2e3032, .7, .4, dos), pinza: M(0x55585b, .6, .5), moldura: M(0x565a5d, .55, 0, dos), llanta: M(0xb4b9bd, .48, .5, dos), cromo: M(0xe4e6e8, .16, 1, dos), azul: M(0x123a7c, .3), tela: M(0x5d6468, .95), interior: M(0x33383c, .95, 0, { side: THREE.BackSide }),
    faro: M(0xdde4e8, .08, .6, { emissive: 0xfff4da, emissiveIntensity: .05, ...dos }), optica: cristal(texEstrias(7, 'rgba(255,255,255,.10)', 'rgba(30,40,48,.10)')), intermitente: cristal(texEstrias(34, 'rgba(255,255,255,.66)', 'rgba(150,160,166,.50)')),
    reflector: M(0xf0f3f5, .16, 1, dos), bombilla: M(0xfff6e0, .2, 0, { emissive: 0xffe2b0, emissiveIntensity: .9 }), naranja: M(0xe0b48a, .25, 0, { emissive: 0xff9a48, emissiveIntensity: .12 }), buje: rotulo(256, 110, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = 'rgba(95,100,105,.8)'; g.lineWidth = 5; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 6, 0, 0, 6.3); g.stroke(); g.font = 'italic 700 62px "Brush Script MT", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', w / 2, h / 2 + 3); }),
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

  const surcos = new Map([[faja, []], [tapa, []], [lateral, []]]);
  const junta = (S, pts, ancho = .008) => { const l = tira(pts, ancho, false, .04, [1, 1]); surcos.get(S).push(l); canales(S, l).forEach((g, i) => g.forEach(q => par(q, [mats.pintura, mats.hueco, mats.hueco][i]))); };

  // Rebaje: la chapa se abre entre dos bordes y dentro queda un fondo hundido, con sus paredes. `lados` son pares [borde de arriba, borde de abajo]
  const hundida = (S, prof) => (a, b, sale = 0) => S(a, b, sale - (prof.call ? prof(a) : prof));
  const rebaje = (S, lados, prof, pared, fondo, { cortes = [], fino = .035 } = {}) => {
    surcos.get(S).push(lados); const F = hundida(S, prof), ar = lados.map(l => l[0]), ab = lados.map(l => l[1]).reverse(), vuelta = ar[0][0] > L / 2 ? [...ab, ...ar] : [...ar, ...ab]; // el lado abierto cae en el centro del coche
    par(rejilla([vuelta.map(([a, b]) => S(a, b, .0004)), vuelta.map(([a, b]) => F(a, b))]), pared); par(panel(F, vuelta, { fino, surcos: cortes }), fondo); return F;
  };
  const tramo = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const moldura = (pts, w, h = .007) => { // tira de goma con relieve: dos lomos y un canal en medio
    const l = tira(pts, w, false, .04, [1, 1]), T = [[0, 0], [.09, h], [.38, h], [.46, h * .35], [.54, h * .35], [.62, h], [.91, h], [1, 0]], g = rejilla(T.map(([t, k]) => l.map(([p, q]) => faja(mezcla(p[0], q[0], t), mezcla(p[1], q[1], t), k)))).toNonIndexed(); g.computeVertexNormals(); par(g, mats.moldura);
  };
  const tubo = (pts, radio, m) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 10, radio, 6), m);
  const arcoEn = (u0, y, s) => u0 + s * sqrt(RA * RA - (y - R) ** 2); // dónde corta el paso de rueda a la altura y

  // --- carrocería baja ---
  const onda = (l, n = 24) => new THREE.CatmullRomCurve3(l.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);
  const tope = (u) => min(.716, borde(u).y - .009), cima = (l) => l.map(u => [u, tope(u)]); // las ópticas llegan hasta el filo del capó
  const gota = [...onda([[.372, .580], [.384, .602], [.405, .637], [.440, .674], [.487, .701], [.555, tope(.555) - .001]], 18), ...cima([.60, .65, .70])], faro = [[.722, .580], [.735, .645], [.745, tope(.745)], ...gota.toReversed()];
  const inter = redondo([[.729, .580], [.742, .645], [.753, tope(.753)], ...cima([.80, .85]), [.90, .703], [.945, .692], [.952, .650], [.938, .582]], .010);
  const aD = arcoRueda(UD, RA, TD, .205), aT = arcoRueda(UT, RA, .205, TT), top = us.map(u => [u, borde(u).y]);
  const linea = (a, b, y) => { const l = []; for (let i = 0; i <= 14; i++) l.push([mezcla(a, b, i / 14), y]); return l; };
  const pd = []; for (let y = TD; y > BD; y -= .035) pd.push([UD - sqrt(RA * RA - (y - R) ** 2), y]);
  const pt = []; for (let y = BT; y < TT; y += .035) pt.push([UT + sqrt(RA * RA - (y - R) ** 2), y]); pt.push([UT + sqrt(RA * RA - (TT - R) ** 2), TT]);
  const repisa = (a, b, y) => rejilla([-.001, .004].map((d, i) => linea(a, b, y + d).map(([u]) => faja(u, i ? y + .003 : y - .003)))); // cierra el escalón del paragolpes
  par(repisa(0, pd[0][0], TD), mats.negro); par(repisa(pt.at(-1)[0], L, TT), mats.pintura); par(cinta(faja, [[pt.at(-1)[0] + .01, TT + .007], [L, TT + .007]], .009, { sale: .007, fino: .03 }), mats.negro);
  // borde redondeado y tapas de capó y maletero
  const fi = [], fn = []; for (const u of us) { const { r, q, y } = borde(u), [, , nx, nz] = enPlanta(u), n0 = normal(faja, u, y, 0), n1 = normal(tapa, q[0], q[2], 0), f = [], g = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, c = cos(a), s = sin(a), n = [0, 1, 2].map(k => n0[k] * c + n1[k] * s), m = Math.hypot(...n); f.push([q[0] + nx * r * c, y + r * s, q[2] + nz * r * c]); g.push(n.map(v => v / m)); } f.unshift(faja(u, y - .004, -.0003)); g.unshift(n0); f.push(tapa(q[0] - nx * .004, q[2] - nz * .004, -.0003)); g.push(n1); fi.push(f); fn.push(g); } // y se mete bajo las piezas vecinas, para que no quede rendija
  par(rejilla(fi, fn), mats.pintura);
  par(rejilla(us.map(u => [faja(u, borde(u).y - .02, -.002), ...[0, .25, .5, .75, 1].map(t => filete(u, t, -.002))])), mats.pintura); // forro bajo el borde: tapa las rendijas entre mallas
  const orilla = us.map(u => borde(u).q), tapon = (l, z, fino) => par(panel(tapa, [...l.map(q => [q[0], q[2]]), [0, z]], { fino, surcos: surcos.get(tapa) }), mats.pintura);

  // --- habitáculo ---
  const enA = (h) => [mezcla(A0[0], A1[0], h), mezcla(A0[1], A1[1], h)], enC = (h) => [mezcla(C0[0], C1[0], h), mezcla(C0[1], C1[1], h)], hs = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
  const v1 = redondo([[-.545, .920], [.005, 1.279], [.13, 1.297], [.325, 1.301], [.285, .918]], .024), v2 = redondo([[.392, .921], [.436, 1.302], [.87, 1.297], [.955, 1.272], [1.205, .953]], .024);
  const techoL = [], ceja = []; for (let i = 0; i <= 24; i++) { const z = mezcla(A1[0], C1[0], i / 24); techoL.push([z, TECHO(z)]); } for (let i = 0; i <= 40; i++) { const z = mezcla(C0[0], A0[0], i / 40); ceja.push([z, pie(z) - .003]); }
  for (const v of [v1, v2]) { par(panel(lateral, v, { sale: -.007 }), mats.vidrio); par(cinta(lateral, v, .02, { cerrada: true, sale: .0015 }), mats.negro); }
  par(panel(lateral, [[1.045, .947], [1.198, .955], [1.060, 1.135]], { sale: .001 }), mats.negro); // triángulo de la puerta trasera
  par(panel(lateral, [[-.535, .923], [-.40, .922], [-.40, 1.008]], { sale: .001 }), mats.negro);
  const techo = []; for (let i = 0; i <= 26; i++) { const f = []; for (let j = -16; j <= 16; j++) { const k = sin(j / 16 * PI / 2), c = 1 - abs(k) ** 2.2, t = i / 26, a = delantera(k, 1), b = trasera(k, 1), z = mezcla(a[2], b[2], t), ze = mezcla(A1[0], C1[0], t); f.push([k * anchoTecho(ze), TECHO(ze) + mezcla(.05, .058, sin(PI * t)) * c ** .62, z]); } techo.push(f); }
  pon(rejilla(techo), mats.pintura); par(rejilla(techoL.map(([z, y]) => [lateral(z, y - .006, -.0006), lateral(z, y, -.0006), [anchoTecho(z) - .008, y + .001, z]])), mats.pintura); // y un forro bajo su unión con el costado
  pon(caj(.026, .024, .055, 0, 1.392, .035, .007), mats.negro); // base de la antena
  // refuerzos bajo la unión de las lunas con el pilar y el techo, que no casan al milímetro
  for (const [P0, P1, S, d, fila] of [[C0, C1, trasera, -.02, techo.at(-1)], [A0, A1, delantera, .02, techo[0]]]) {
    par(rejilla(hs.map(h => { const y = mezcla(P0[1], P1[1], h), z = mezcla(P0[0], P1[0], h); return [lateral(z + d, y, -.002), lateral(z, y, -.0006), S(1, h, -.0006), S(.97, h, -.003)]; })), mats.pintura);
    pon(rejilla(fila.map((p, j) => { const k = sin((j - 16) / 16 * PI / 2); return [p, S(k, 1), S(k, .985, -.002)]; })), d < 0 ? mats.pintura : mats.negro);
  }
  const eL = [1.2, .55 * 1.5], lunaD = redondo([[-.885, .07], [-.87, .955], [.87, .955], [.885, .07]], .05), negroT = redondo([[-.925, .015], [-.978, .955], [.978, .955], [.925, .015]], .15), lunaT = redondo([[-.865, .075], [-.922, .90], [.922, .90], [.865, .075]], .12); // chart en k: 1 ≈ 0,7 m
  const todo = [[-.915, -.03], [-.915, 1], [.915, 1], [.915, -.03]], opL = { escala: eL, fino: .11 };
  pon(panel(delantera, todo, { ...opL, huecos: [lunaD] }), mats.negro); pon(panel(delantera, lunaD, opL), mats.vidrio);
  pon(panel(trasera, negroT, { ...opL, huecos: [lunaT] }), mats.negro); pon(funde(panel(trasera, [[-1.006, -.05], [-1.006, 1], [1.006, 1], [1.006, -.05]], { ...opL, fino: .05, huecos: [negroT] }), false), mats.pintura); pon(panel(trasera, lunaT, opL), mats.vidrio);
  for (const l of [-1, 1]) pon(panel(delantera, [[l * 1.006, -.03], [l * 1.006, 1], [l * .914, 1], [l * .914, -.03]], opL), mats.pintura); // canto pintado de los montantes
  // interior: bañera, salpicadero, asientos y volante
  pon(caj(1.42, .56, 1.95, 0, .60, .35), mats.interior); pon(caj(1.38, .2, .40, 0, .775, -.55, .05), mats.plastico); pon(caj(1.34, .05, .46, 0, .90, 1.28), mats.plastico); pon(caj(1.36, .5, .05, 0, .7, 1.1), mats.plastico);
  for (const x of [-.34, .34]) { pon(caj(.48, .14, .5, x, .47, .22, .05), mats.tela); pon(caj(.46, .62, .13, x, .77, .49, .055, .2), mats.tela); pon(caj(.27, .17, .09, x, 1.15, .565, .04, .15), mats.tela); pon(caj(.27, .13, .08, x, 1.05, 1.13, .035, .15), mats.tela); }
  pon(caj(1.25, .5, .13, 0, .75, 1.03, .05, .25), mats.tela);
  const vol = new THREE.TorusGeometry(.18, .014, 8, 28); vol.rotateX(-.4); vol.translate(-.34, .93, -.27); pon(vol, mats.negro); const eje = new THREE.CylinderGeometry(.03, .05, .25, 10); eje.rotateX(1.2); eje.translate(-.34, .89, -.36); pon(eje, mats.negro);
  pon(caj(.2, .055, .03, 0, 1.262, -.09, .012), mats.negro); // espejo interior

  // --- juntas, molduras y detalles del costado ---
  const z2u = (l) => l.map(([z, y]) => [U(z), y]), J = (l) => { junta(faja, z2u(l)); const a = z2u(l).filter(([u, y]) => y > borde(u).y - .03 && y < borde(u).y + .001); if (a.length > 1) { const q = a.reduce((m, p) => p[1] > m[1] ? p : m); a.splice(a[0] === q ? 0 : a.length, 0, [q[0], borde(q[0]).y + .0015]); par(cinta(faja, a, .005, { sale: .0006, fino: .01 }), mats.hueco); } }; // arriba, el forro del hombro ciega el canal: se pinta encima
  J(onda([[-.69, .325], [-.715, .45], [-.713, .70], [-.700, .875]], 60)); J(onda([[.325, .325], [.318, .60], [.342, .905]], 60)); J(onda([[1.271, .895], [1.232, .80], [1.155, .70], [1.02, .615], [.93, .50], [.892, .40], [.885, .325]], 80)); J([[-.694, .322], [.889, .322]]); par(cinta(faja, z2u([[-.85, .275], [.93, .275]]), .004, { sale: .0012 }), mats.junta);
  for (const [m, d, a] of [[mats.brillo, -.0045, .005], [mats.pliegue, 0, .0045]]) par(cinta(faja, z2u(onda([[-1.60, .690], [-1.2, .722], [-.7, .752], [.2, .770], [1.15, .784], [1.60, .782], [2.046, .775]], 40)).map(([u, y]) => [u, y + d]), a, { sale: .001, fino: .02, surcos: surcos.get(faja) }), m); // nervio de la cintura, a la altura de las manillas
  junta(lateral, [[-.692, .882], [-.045, 1.300], [.12, 1.315], [.5, 1.321], [.86, 1.317], [.955, 1.296], [.995, 1.262], [1.2796, .901]], .007); junta(lateral, [[.339, .875], [.381, 1.318]], .007);
  for (const [a, b] of [[-.701, -.692], [.340, .340], [1.2675, 1.2796]]) par(cinta(filete, [[U(a), -.04], [U(b), .27]], .005, { sale: .0008, escala: [1, .06], fino: .004 }), mats.hueco); for (const l of [[[-.692, .880], [-.654, .9065]], [[.3395, .879], [.3418, .906]], [[1.2796, .901], [1.260, .926]]]) par(cinta(lateral, l, .005, { sale: .0006, fino: .01 }), mats.hueco); // la junta sigue por el hombro
  for (const [a, b, ya, yb] of [[-.862, -.728, .552, .553], [-.70, .305, .553, .562], [.338, .965, .562, .570]]) { // moldura de las puertas
    moldura(z2u([[a, ya], [b, yb]]), .034); }
  for (const [u0, y0, y1] of [[UD, BD, .21], [UT, .21, BT]]) par(cinta(faja, arcoRueda(u0, RA + .002, y0, y1), .007, { sale: .001 }), mats.junta);
  for (const [z, y] of [[.165, .795], [1.085, .815]]) { const x = faja(U(z), y)[0]; par(caj(.022, .042, .155, x + .003, y, z, .009), mats.negro); par(caj(.03, .022, .11, x + .008, y - .003, z, .008), mats.plastico); }
  { const c = new THREE.CylinderGeometry(.012, .012, .008, 14); c.rotateZ(PI / 2); c.translate(faja(U(.185), .728)[0], .728, .185); par(c, mats.negro); }
  par(caj(.012, .028, .05, faja(U(-.80), .606)[0], .606, -.80, .004), mats.repetidor); // intermitente lateral
  { const e = new RoundedBoxGeometry(.195, .132, .115, 4, .034), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / .195 + .5; p.setY(i, p.getY(i) * mezcla(.90, 1, k)); p.setZ(i, p.getZ(i) * mezcla(1, .82, k)); } e.computeVertexNormals(); e.rotateY(.20); e.translate(.868, .985, -.43); par(e, mats.pintura); // retrovisores: carcasa, brazo y luna
    par(caj(.13, .034, .07, .775, .918, -.445, .012, 0, .12), mats.negro); const m = new THREE.PlaneGeometry(.158, .098); m.rotateY(.20); m.translate(.881, .985, -.3725); par(m, mats.negro); const c = new THREE.PlaneGeometry(.146, .086); c.rotateY(.20); c.translate(.8813, .985, -.3712); par(c, mats.cromo); }
  { const e = rotulo(96, 128, (g, w, h) => { g.lineWidth = 7; g.fillStyle = '#c9ced1'; g.strokeStyle = '#565b5f'; g.beginPath(); g.moveTo(14, 26); g.lineTo(82, 26); g.lineTo(82, 74); g.quadraticCurveTo(78, 106, 48, 120); g.quadraticCurveTo(18, 106, 14, 74); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#6a7075'; g.fillRect(24, 6, 48, 13); g.fillStyle = '#7b2030'; g.fillRect(26, 40, 44, 28); g.fillStyle = '#25408a'; g.fillRect(34, 72, 28, 26); }); e.metalness = .4;
    for (const u of [U(-.80), -U(-.80)]) pegar(e, .030, .040, faja, u, .672, .003); } // escudo Ghia de la aleta
  { const t = redondo([[U(1.566), .652], [U(1.566), .755], [U(1.720), .757], [U(1.720), .650]], .032), m = t.reduce((q, p) => [q[0] + p[0] / t.length, q[1] + p[1] / t.length], [0, 0]), mete = (d) => t.map(p => { const l = Math.hypot(p[0] - m[0], p[1] - m[1]); return [p[0] - (p[0] - m[0]) * d / l, p[1] - (p[1] - m[1]) * d / l]; });
    pon(panel(faja, mete(.001), { sale: .0012, fino: .03 }), mats.pintura); pon(cinta(faja, mete(.004), .0026, { cerrada: true, sale: .0016, fino: .02 }), mats.brillo); pon(cinta(faja, t, .0045, { cerrada: true, sale: .0018, fino: .02 }), mats.hueco); } // tapa de la gasolina, solo en el lado derecho
  // capó y maletero: líneas de cierre
  const canal = (a, b, d) => orilla.filter(q => q[2] > a && q[2] < b).map(q => [q[0] - d, q[2]]);
  const cruza = (u, v = u) => { const q = borde(v).q; par(cinta(filete, [[u, -.02], [mezcla(u, v, .35), .5], [v, 1.02]], .006, { sale: .002, escala: [1, .045], fino: .008 }), mats.junta); return [q[0], q[2]]; };
  { const e = cruza(.749, .797); junta(tapa, onda([e, [.700, -1.69], [.706, -1.52], [.711, -1.25], [.733, -.95], canal(-.80, -.66, .03).at(-1)], 40)); } junta(faja, [[.70, borde(.70).y - .0045], [.749, borde(.749).y]]);
  { const c = onda([[0, -.898], [.35, -.874], [.70, -.795]], 30); par(cinta(tapa, c, .052, { sale: .0015 }), mats.plastico); par(panel(tapa, [...c, [.70, -.612], [0, -.612]], { sale: .0015, fino: .08 }), mats.negro); par(cinta(tapa, c.map(([x, z]) => [x, z - .029]), .006, { sale: .0018 }), mats.hueco); // rejilla de ventilación al pie del parabrisas
    for (let x = .015; x < .50; x += .0125) { const z = -.898 + .024 * (x / .35) ** 1.9; par(cinta(tapa, [[x, z - .013], [x, z + .017]], .0055, { sale: .0026, fino: .1 }), mats.hueco); }
    par(caj(.022, .012, .018, .283, tapa(.283, -.955)[1] + .004, -.955, .004), mats.negro); } // surtidores
  const uX = (x) => { let a = L - .95, b = L; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (faja(m, .78)[0] > x) a = m; else b = m; } return (a + b) / 2; }, corte = uX(.655); // x en la zaga → u
  junta(tapa, [[.665, 1.52], [.660, 1.85], cruza(corte)]); junta(faja, [[corte, borde(corte).y], [corte, .842]]);

  // --- frontal ---
  // cada óptica es un hueco en la chapa: paredes, reflector en forma de cuenco, bombilla y cristal estriado por delante
  const optica = (borde, [cu, cy], [ru, ry], orilla, fondo, vidrio, luz, radio, marco, facetas = 0) => {
    const cuenco = (u, y, sale = 0) => faja(u, y, sale - orilla - (fondo - orilla) * Math.exp(-(((u - cu) / ru) ** 2) - ((y - cy) / ry) ** 2) - facetas * cos((u - cu) * 85) * cos((y - cy) * 60)), vuelta = [...borde, borde[0]];
    par(panel(cuenco, borde, { fino: facetas ? .008 : .016 }), mats.reflector); par(rejilla([vuelta.map(([u, y]) => faja(u, y, .005)), vuelta.map(([u, y]) => cuenco(u, y))]), mats.plastico);
    par(panel(faja, borde, { sale: .006, fino: .035, uv: true }), vidrio); par(cinta(faja, borde, marco, { cerrada: true, sale: .0065, fino: .04 }), marco > .005 ? mats.negro : mats.junta);
    const b = new THREE.SphereGeometry(radio, 14, 10); b.translate(...faja(cu, cy, -fondo + radio * 1.3)); par(b, luz);
  };
  optica(faro, [.565, .645], [.14, .060], .024, .072, mats.optica, mats.bombilla, .012, .0042, .0013);
  { const b = new THREE.SphereGeometry(.013, 14, 10), c = new THREE.TorusGeometry(.024, .003, 8, 24), n = normal(faja, .688, .650, 0), o = new THREE.Object3D(), q = faja(.688, .650, -.018); o.lookAt(...n); c.applyQuaternion(o.quaternion); for (const g of [b, c]) g.translate(...q); par(b, mats.bombilla); par(c, mats.cromo); } // luz de posición, en su propio aro
  optica(inter, [.835, .642], [.09, .065], .012, .034, mats.intermitente, mats.naranja, .008, .0028);
  // el corte del capó baja por el borde del faro hasta la parrilla, que es del color del coche con una ranura a cada lado del óvalo
  junta(faja, [[0, .678], [.33, .678], ...onda([[.40, .6785], [.436, .6835], [.482, .7095], [.555, borde(.555).y - .0045], [.62, borde(.62).y - .0045], [.70, borde(.70).y - .0045]], 24)], .007); par(cinta(faja, [...onda([[.436, .6835], [.482, .7095], [.555, borde(.555).y - .0045], [.62, borde(.62).y - .0045], [.70, borde(.70).y - .0045]], 24), [.749, borde(.749).y]], .0046, { sale: .0014, fino: .01 }), mats.hueco); // junto al filo, el forro ciega el canal: se pinta encima
  { // parrilla: rebaje del color del coche con una ranura a cada lado del óvalo y otra larga debajo
    const ranura = [0, .012, .03, .06, .2, .35, .5, .65, .8, .94, .97, .988, 1].map(t => { const m = .0145 * mezcla(.45, 1, sqrt(max(0, 1 - (max(abs(t - .5) - .44, 0) / .06) ** 2))); return [[mezcla(.063, .350, t), .630 + m], [mezcla(.063, .326, t), .630 - m]]; });
    const F = rebaje(faja, tramo(14, t => [[t * .388, .668 - .004 * paso(.93, 1, t)], [t * .352, .592 + .004 * paso(.93, 1, t)]]), .016, mats.hondo, mats.pintura, { cortes: [ranura] });
    const v = [...ranura.map(l => l[0]), ...ranura.map(l => l[1]).reverse()]; v.push(v[0]); par(rejilla([v.map(([a, b]) => F(a, b, .0002)), v.map(([a, b]) => F(a, b, -.03))]), mats.hondo); par(panel(F, v.slice(0, -1), { sale: -.03 }), mats.hueco);
    rebaje(faja, tramo(12, t => [[t * .362, .5850], [t * .362, .5745]]), .022, mats.hondo, mats.hueco);
    const c = new THREE.CylinderGeometry(.5, .5, .022, 32); c.rotateX(PI / 2); c.scale(.124, .052, 1); { const p = c.attributes.position, k = (faja(0, .653)[2] - faja(0, .613)[2]) / .04; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getY(i) * k); } c.translate(0, .633, faja(0, .633)[2] + .0055); pon(c, mats.cromo); }
  const logo = ovalo(); pegar(logo, .123, .051, faja, 0, .633, .0072);
  // paragolpes: línea doble, toma central con remates claros y faldón
  moldura([[0, .527], [arcoEn(UD, .527, -1) - .022, .527]], .020); par(cinta(faja, [[.622, .442], [arcoEn(UD, .442, -1) - .004, .442]], .004, { sale: .0012, fino: .02 }), mats.pliegue);
  { // toma inferior: rebaje que se afina hacia los lados, con barras del color del coche
    const cy = .434, H = .035, X = .613, prof = (u) => .028 * (1 - .6 * paso(.42, .60, abs(u))), boca = tramo(12, t => [[t * .352, .4650], [t * .352, .4030]]);
    const ovalado = [...tramo(16, t => t * (X - H)), ...tramo(10, t => X - H + H * sin(max(t, .05) * PI / 2)).slice(1)].map(u => { const h = max(.002, H * sqrt(max(0, 1 - (max(0, u - X + H) / H) ** 2))); return [[u, cy + h], [u, cy - h]]; }), F = rebaje(faja, ovalado, prof, mats.hondo, mats.pintura, { cortes: [boca] }), labio = [...ovalado.map(l => l[0]), ...ovalado.map(l => l[1]).reverse()];
    par(cinta(faja, labio, .007, { sale: .0016, fino: .02 }), mats.pintura); par(cinta(faja, labio, .0028, { sale: .0020, fino: .02 }), mats.pliegue); // labio de la boca
    const v = [...boca.map(l => l[0]), ...boca.map(l => l[1]).reverse()]; par(rejilla([v.map(([a, b]) => F(a, b, .0002)), v.map(([a, b]) => F(a, b, -.035))]), mats.hondo); par(panel(F, v, { sale: -.035 }), mats.hueco);
    const barra = (p, q, w) => { const l = tira([p, q], w, false, .05, [1, 1]), g = rejilla([[0, -.02], [.12, .004], [.88, .004], [1, -.02]].map(([t, h]) => l.map(([a, b]) => F(mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), h)))).toNonIndexed(); g.computeVertexNormals(); par(g, mats.hondo); };
    barra([0, cy], [.47, cy], .010); for (const u of [.0, .175, .350]) barra([u, .401], [u, .467], .008);
    for (let y = .4085; y < .462; y += .0073) par(cinta(F, [[.462, y], [mezcla(.592, .570, abs(y - cy) / H), y]], .0022, { sale: .0008, fino: .02 }), mats.pliegue); // estrías de las puntas
    pon(panel(F, redondo([[.357, .4045], [.357, .4635], [.452, .4635], [.452, .4045]], .012), { sale: .0012 }), mats.hueco); // hueco de la argolla de remolque, solo a un lado
    const an = new THREE.TorusGeometry(.0165, .0055, 8, 24), o = new THREE.Object3D(); o.lookAt(...normal(faja, .425, cy, 0)); an.applyQuaternion(o.quaternion); an.translate(...faja(.425, cy, -.010)); pon(an, mats.cromo); }
  // --- zaga ---
  // piloto que dobla la esquina: rojo abajo; arriba, ámbar fuera y marcha atrás gris dentro
  const pi = uX(.478), pa = uX(.512), pm = uX(.592), eb = U(2.015), ea = U(2.05), bajoP = .688, alt = .840, corteP = .780, en = (y) => mezcla(eb, ea, (y - bajoP) / (alt - bajoP)), den = (y) => mezcla(pi, pa, max(0, (y - bajoP) / (alt - bajoP)) ** 2.2);
  const lado = (f, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const y = mezcla(a, b, i / n); return [f(y), y]; });
  const rojo = [...lado(en, bajoP, corteP - .002), ...lado(den, corteP - .002, bajoP)], arriba = [[ea + .025, alt], [pa - .045, alt], [pa - .018, alt - .004], [pa - .004, alt - .016]];
  const ambar = [[en(corteP + .002), corteP + .002], [en(alt - .02), alt - .02], [ea + .008, alt - .006], arriba[0], [pm - .002, alt], [pm - .002, corteP + .002]], gris = [[pm + .002, corteP + .002], [pm + .002, alt], ...arriba.slice(1), ...lado(den, alt - .03, corteP + .002, 3)];
  for (const [l, m, c, t] of [[rojo, mats.piloto, mats.celdaR, mats.rojoC], [ambar, mats.ambar, mats.celdaA, mats.ambarC], [gris, mats.marcha, mats.celdaG, mats.grisC]]) { // cada color es una celda hundida tras su plástico
    const v = [...l, l[0]]; par(panel(faja, l, { sale: -.024, fino: .035, uv: true }), m); par(rejilla([v.map(([a, b]) => faja(a, b, .008)), v.map(([a, b]) => faja(a, b, -.024))]), c); par(panel(faja, l, { sale: .009, fino: .035 }), t); }
  for (const t of [1 / 3, 2 / 3]) { const f = (y) => mezcla(en(y), den(y), t), l = lado(f, bajoP + .002, corteP - .004); par(rejilla([l.map(([a, b]) => faja(a, b, .007)), l.map(([a, b]) => faja(a, b, -.024))]), mats.celdaR); }
  for (const t of [1 / 6, 5 / 6]) { const y = .735, e = new THREE.SphereGeometry(.032, 20, 12); e.scale(1, 1, .45); e.translate(...faja(mezcla(en(y), den(y), t), y, -.022)); par(e, mats.piloto); } // casquillos redondos de posición y freno
  const marcoP = [...lado(en, bajoP, alt - .02), [ea + .008, alt - .006], ...arriba, ...lado(den, alt - .03, bajoP)]; par(cinta(faja, marcoP, .008, { cerrada: true, sale: .0095, fino: .04 }), mats.negro); par(cinta(faja, [[en(corteP), corteP], [den(corteP), corteP]], .003, { sale: .0098, fino: .04 }), mats.negro);
  par(cinta(faja, [[pi, .684], [pi, TT + .01]], .007, { sale: .003 }), mats.junta); par(cinta(faja, [[eb - .012, .686], [pi, .686]], .004, { sale: .003 }), mats.pliegue);
  rebaje(faja, [[[L - .306, .796], [L - .306, .684]], ...tramo(8, t => [[mezcla(L - .280, L, t), .800], [mezcla(L - .280, L, t), .656]])], .016, mats.panel, mats.panel); // hueco de la matrícula
  // panel negro entre pilotos, con el hueco de la matrícula algo más bajo
  par(panel(faja, [...lado(den, .686, .818, 8), [L, .818], [L, .648], [L - .285, .648], [L - .315, .686]], { sale: .003, fino: .05, surcos: surcos.get(faja) }), mats.panel);
  for (const [y, a, m] of [[.455, .006, mats.pliegue]]) { const k = UT + sqrt(RA * RA - (y - R) ** 2); par(cinta(faja, [[k + .012, y], [L, y]], a, { sale: .003 }), m); }
  moldura([[arcoEn(UT, .546, 1) + .012, .546], [L, .546]], .021);
  pon(caj(.085, .016, .03, 0, .624, faja(L, .60)[2] - .016, .006), mats.negro); // tapa del enganche
  const efi = rotulo(128, 48, (g, w, h) => { g.fillStyle = '#8f979c'; g.font = '700 38px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EFI', w / 2, h / 2 + 3); }); pegar(efi, .062, .023, faja, uX(.418), .706, .006);
  const placa = rotulo(512, 110, (g, w, h) => { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#111'; g.font = '700 88px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ZA 1000 LS', w / 2, h / 2 + 8); });
  pegar(placa, .52, .11, faja, L, .726, -.010); pegar(placa, .5, .107, faja, 0, .318, .019); pegar(logo, .112, .049, faja, uX(.545), .894, .006);
  const letras = rotulo(768, 110, (g, w, h) => { g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [c, d] of [['rgba(225,230,234,.9)', 5], ['#1b2230', 0]]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = d; const t = (x, y, q) => d ? g.strokeText(q, x, y) : g.fillText(q, x, y); g.font = '800 82px Overpass, sans-serif'; t(10, h / 2 + 7, 'ORION'); t(318, h / 2 + 7, '1.6'); g.font = 'italic 700 92px "Brush Script MT", cursive'; t(480, h / 2 + 2, 'Ghia'); } }); pegar(letras, .40, .0573, faja, 2 * L - uX(.405), .894, .006);
  pon(caj(.042, .052, .016, 0, .828, faja(L, .828)[2] + .004, .007), mats.negro); { const c = new THREE.CylinderGeometry(.012, .012, .012, 16); c.rotateX(PI / 2); c.translate(0, .834, faja(L, .834)[2] + .012); pon(c, mats.cromo); } // cerradura
  // limpiaparabrisas, antena, escape y bajos
  const palo = (S, a, b, w, sale) => pon(cinta(S, [a, b], w, { sale, escala: [.7, .8] }), mats.negro);
  for (const [q, a, b, c] of [[.86, .47, .55, -.20], [.05, -.42, -.27, -.90]]) { // limpias: eje, brazo y escobilla
    const D = (k, h, s) => delantera(k, h, s), h = (k) => .075 + .045 * (b - k) / (b - c); tubo([D(q, -.015, .012), D(mezcla(q, a, .5), .03, .030), D(a, h(a) + .004, .032), D(mezcla(b, c, .5), h(mezcla(b, c, .5)), .026)], .0065, mats.negro); tubo([0, .25, .5, .75, 1].map(t => D(mezcla(b, c, t), h(mezcla(b, c, t)), .014)), .0055, mats.negro);
    const e = new THREE.CylinderGeometry(.014, .016, .022, 12); e.translate(...D(q, -.015, .010)); pon(e, mats.negro); }
  palo(trasera, [-.02, .035], [-.40, .085], .022, .014); palo(trasera, [-.18, .045], [-.80, .10], .013, .018);
  { const a = new THREE.CylinderGeometry(.0018, .003, .36, 6); a.translate(0, .18, 0); a.rotateX(.95); a.translate(0, 1.385, .02); pon(a, mats.negro); const e = new THREE.CylinderGeometry(.02, .02, .2, 14, 1, true); e.rotateX(PI / 2); e.translate(-.42, .285, 2.05); pon(e, mats.llanta); }
  pon(caj(1.3, .10, 3.6, 0, .335, .05), mats.hueco); pon(caj(1.46, .06, 1.6, 0, .24, .04), mats.hueco); pon(caj(1.0, .3, 3.75, 0, .5, .155), mats.hueco);
  // forro de los pasos de rueda: sale del borde de la chapa hacia dentro, así no asoma aunque la carrocería se curve
  for (const [u0, e, y0, y1] of [[UD, EJE_D, BD, .205], [UT, EJE_T, .205, BT]]) { const b = arcoRueda(u0, RA, y0, y1).map(([u, y]) => faja(u, y, -.003)); par(rejilla([b, b.map(([, y, z]) => [.49, y, z])]), mats.hueco); par(caj(.02, .33, .74, .5, .505, e), mats.hueco); }

  // --- chapa con las juntas abiertas ---
  par(panel(faja, [...linea(0, aD[0][0], TD + .002), ...aD.slice(1), ...aT.slice(0, -1), ...linea(aT.at(-1)[0], L, TT + .002), ...top.toReversed()], { fino: detalle, alza: .02, huecos: [faro, inter, marcoP], surcos: surcos.get(faja) }), mats.pintura);
  par(panel(faja, [...linea(0, pd[0][0], TD - .004), ...pd.slice(1), ...linea(pd.at(-1)[0], 0, BD)], { fino: detalle, alza: .012, surcos: surcos.get(faja) }), mats.pintura);
  par(panel(faja, [...linea(pt[0][0], L, BT), ...linea(L, pt.at(-1)[0], TT - .004), ...pt.slice(0, -1).reverse()], { fino: detalle, alza: .012, surcos: surcos.get(faja) }), mats.pintura);
  tapon(orilla.filter(q => q[2] < -.62), -.62, .035); tapon(orilla.filter(q => q[2] > 1.46), 1.46, .1);
  par(funde(panel(lateral, [...hs.slice(0, -1).map(enA), ...techoL, ...hs.slice(0, -1).reverse().map(enC), ...ceja], { huecos: [v1, v2], fino: .03, surcos: surcos.get(lateral) }), true), mats.pintura);

  for (const [m, l] of lotes) { const o = new THREE.Mesh(mergeGeometries(l), m); const claro = [mats.vidrio, mats.optica, mats.intermitente, mats.rojoC, mats.ambarC, mats.grisC].includes(m); o.castShadow = !claro; o.renderOrder = claro ? 2 : 0; caja.add(o); }

  const atras = -COCHE.a - EJE_D; caja.position.z = atras; // la física gira en torno al centro de gravedad, que va adelantado
  const modeloD = rueda(mats, true), modeloT = rueda(mats, false);
  const ruedas = [[-1, EJE_D], [1, EJE_D], [-1, EJE_T], [1, EJE_T]].map(([l, z]) => { const p = new THREE.Group(), r = (z < 0 ? modeloD : modeloT).clone(), g = new THREE.Group(); if (z < 0) { const c = new THREE.Mesh(new RoundedBoxGeometry(.05, .12, .055, 2, .012), mats.pinza); c.position.set(l * .022, .02, .105); p.add(c); } if (l < 0) r.rotation.y = PI; g.add(r); p.add(g); p.position.set(l * VIA, R, z + atras); raiz.add(p); return { p, r: g, l, del: z < 0 }; });
  // sombra de contacto: oscurece el asfalto bajo el coche
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, map: textura(lienzo(128, 256, (g) => { g.filter = 'blur(13px)'; g.fillStyle = 'rgba(8,9,12,.85)'; g.fillRect(27, 34, 74, 188); }), { repetir: false }) }));
  mancha.rotation.x = -PI / 2; mancha.position.set(0, .035, .09 + atras); raiz.add(mancha);
  return { raiz, caja, mats, ruedas,
    pintar(c, metal = .45) { mats.pintura.color.set(c); mats.hondo.color.set(c); mats.pintura.metalness = metal; // 0 = pintura lisa, sin metalizar
      mats.pliegue.color.set(c).multiplyScalar(.42); mats.brillo.color.set(c).lerp(new THREE.Color(0xffffff), .28); },
    actualizar(f, alfa = 1) {
      raiz.position.set(f.x, f.y + .03, f.z); raiz.rotation.set(0, 0, 0); raiz.rotation.order = 'YXZ';
      raiz.rotation.y = f.rumbo; raiz.rotation.x = this.px = mezcla(this.px ?? f.pend, f.pend, alfa); raiz.rotation.z = this.pz = mezcla(this.pz ?? -f.peralte, -f.peralte, alfa);
      caja.rotation.x = f.cabeceo; caja.rotation.z = f.balanceo; caja.position.y = -.02 - abs(f.balanceo) * .1;
      for (const w of ruedas) { w.p.rotation.y = w.del ? f.volante : 0; w.r.rotation.x = -f.rodado * COCHE.rueda / R; }
      mats.piloto.emissiveIntensity = f.freno > .05 ? 8 : .10;
    } };
}

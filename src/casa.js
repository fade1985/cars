// Casas medidas una a una: el tejado sale del láser (aleros, cumbrera y faldones, con su altitud) y los huecos se colocan a mano, cara por cara, mirando la casa de verdad.
// Las levanta la misma Obra de calle.js. Sin dependencia de Three.js: asentar.js también pregunta aquí por la huella.
//
//   techo: [x0, z0, x1, z1, fondo]   borde del tejado: de la esquina izquierda de la fachada a la derecha, vista desde fuera, y metros hacia atrás
//   alero: [delante, detrás]         altitud del borde, en metros sobre el mar
//   cumbre: [altitud, v, i, d]       a `v` metros de la fachada, y lo que le falta por cada punta para llegar al costado (0, hastial; más, faldón)
//   borde, punta                     en vez de los tres de arriba, para plantas que no son un rectángulo: [[x, z, altitud]…] y los dos extremos de la cumbrera [[x, z], [x, z], altitud], con la suya cada uno si no está a nivel: [x, z, altitud]
//   mansarda: [altitud, d, [lados]]  por debajo de ese borde, otro faldón más empinado que sale `d` metros y baja hasta la altitud; sin lados, todo alrededor
//   vuelo: .4 o [cara 0, 1, 2, 3]    lo que sobresale el tejado de la pared
//   choque: [x, z, a, b, giro]       la caja contra la que se choca, si no vale la que envuelve la planta; o varias, [[…], […]]
//   caras: { 0: [piezas], 1: … }     0, la fachada; 1, la derecha vista desde ella; 2, la trasera; 3, la izquierda
//
// Cada pieza es [tipo, u, y, …]: `u` de 0 a 1 a lo largo de la cara, de izquierda a derecha vista desde fuera; `y`, metros sobre el suelo a mitad de la cara,
// metros por debajo del alero si es negativa, o null para apoyarla en el suelo que tenga delante.
import { azar } from './mundo.js';
import { LADO } from './muros.js';

const MUROS = { piedra: 1, laja: 1, ladrillo: 1, sillar: 1, aplacado: 1, seca: 1, nada: 1, lisa: 1, lama: 1, teja: 1 }, mat = (m) => MUROS[m] ? m : 'revoco', HOJA = .14;
const resta = (a, b) => [a[0] - b[0], a[1] - b[1]], largo = (a) => Math.hypot(a[0], a[1]);

// Un polígono con cada lado metido `k(i)` metros (o sacado, si es negativo)
function contorno(borde, k) {
  const n = borde.length, lineas = borde.map((p, i) => { const q = borde[(i + 1) % n], d = resta(q, p), l = largo(d), t = [d[0] / l, d[1] / l]; return { p: [p[0] + t[1] * k(i), p[1] - t[0] * k(i)], t }; });
  return lineas.map((b, i) => { const a = lineas[(i + n - 1) % n], den = a.t[0] * b.t[1] - a.t[1] * b.t[0], d = resta(b.p, a.p), s = (d[0] * b.t[1] - d[1] * b.t[0]) / den; return [a.p[0] + a.t[0] * s, a.p[1] + a.t[1] * s]; });
}
// Tejado, paredes y huella de una casa, en coordenadas del mundo
export function medida(e) {
  let { borde, punta } = e;
  if (!borde) {
    const [ax, az, bx, bz, F] = e.techo, W = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / W, dz = (bz - az) / W, P = (u, v) => [ax + dx * u + dz * v, az + dz * u - dx * v], [y0, y1] = [].concat(e.alero, e.alero), [yc, v, i, d] = e.cumbre;
    borde = [[...P(0, 0), y0], [...P(W, 0), y0], [...P(W, F), y1], [...P(0, F), y1]]; punta = [P(i, v), P(W - d, v), yc];
  }
  const n = borde.length, [L, R, yc] = punta, faldones = [], planos = [], junto = (p, i) => e.techo ? (i === 0 || i === 3 ? L : R) : largo(resta(p, L)) < largo(resta(p, R)) ? L : R;
  borde.forEach((p, i) => {
    const j = (i + 1) % n, q = borde[j], a = junto(p, i), b = junto(q, j), pts = [p, q]; for (const c of a === b ? [a] : [b, a]) if (pts.every(k => largo(resta(k, c)) > .05)) pts.push([c[0], c[1], c[2] ?? yc]);
    plano(pts, i);
  });
  function plano(pts, i) {
    if (pts.length < 3) return; const [o, u, w] = pts, ux = u[0] - o[0], uz = u[1] - o[1], uy = u[2] - o[2], wx = w[0] - o[0], wz = w[1] - o[1], wy = w[2] - o[2], den = ux * wz - uz * wx; if (Math.abs(den) < .6) return; // hastial: no hay faldón
    const gx = (uy * wz - uz * wy) / den, gz = (ux * wy - uy * wx) / den; faldones.push({ pts, lado: i }); planos.push([gx, gz, o[2] - gx * o[0] - gz * o[1]]);
  }
  const dentro = borde; if (e.mansarda) { const [y, d, lados] = e.mansarda, sale = contorno(borde, i => !lados || lados.includes(i) ? -d : 0); borde = sale.map(([x, z], i) => [x, z, !lados || lados.includes(i) || lados.includes((i + n - 1) % n) ? y : dentro[i][2]]); borde.forEach((p, i) => { const j = (i + 1) % n; if (!lados || lados.includes(i)) plano([p, borde[j], dentro[j], dentro[i]], i); }); }
  const altura = (x, z) => Math.min(...planos.map(([a, b, c]) => a * x + b * z + c)), vuelo = (i) => Array.isArray(e.vuelo) ? e.vuelo[i] ?? .4 : e.vuelo ?? .4;
  // las paredes, metidas lo que vuela cada alero
  const pies = contorno(borde, vuelo);
  const muros = pies.map((a, i) => { const b = pies[(i + 1) % n], d = resta(b, a), l = largo(d); return { a, b, l, t: [d[0] / l, d[1] / l], f: [-d[1] / l, d[0] / l] }; });
  const { t, f } = muros[0], U = pies.map(p => p[0] * t[0] + p[1] * t[1]), V = pies.map(p => p[0] * f[0] + p[1] * f[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), fi = Math.atan2(f[0], f[1]), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  const [choque, ...mas] = (Array.isArray(e.choque?.[0]) ? e.choque : e.choque ? [e.choque] : []).map(([x, z, a, b, ang]) => ({ x, z, a, b, ang })), caja = choque || { x: um * t[0] + vm * f[0], z: um * t[1] + vm * f[1], a: u1 - u0, b: v1 - v0, ang: -fi };
  return { borde, dentro, punta, faldones, altura, muros, vuelo, pies, mas, caja: { ...caja, fi, ancho: u1 - u0, fondo: v1 - v0, alto: 6 } };
}
export const dentro = (pies, x, z) => pies.every((a, i) => { const b = pies[(i + 1) % pies.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0; });

const MARCO = 0xf2f0ea, HIERRO = 0x25282a, PIEDRA = 0xc2b9a8, NEGRO = 0x17181a;
export function casa(o, m, e) {
  const T = medida(e), r = azar(Math.abs(Math.round(T.caja.x * 13 + T.caja.z * 7))), semilla = Math.abs(Math.round(T.caja.x * 3 + T.caja.z * 7)) % 16 * 64, color = e.color ?? 0xffffff;
  T.muros.forEach((w, k) => {
    const P = (u, s = 0) => [w.a[0] + w.t[0] * u + w.f[0] * s, w.a[1] + w.t[1] * u + w.f[1] * s], piezas = (Array.isArray(e.caras) ? e.caras[k] : e.caras?.[k]) || [], suelo = (u, s = .5) => m.altura(...P(u, s)), y0 = suelo(w.l / 2), fi = Math.atan2(w.f[0], w.f[1]);
    const cima = (u) => T.altura(...P(u)) - .03 - y0, pie = Math.min(...[0, .25, .5, .75, 1].flatMap(t => [suelo(t * w.l), suelo(t * w.l, -.2)])) - y0 - .5;
    const Y = (y, u, h = 0) => y === null ? suelo(u) - y0 : y < 0 ? cima(u) + y : y; o.origen(w.a[0], y0, w.a[1], fi);
    dibuja(o, { e, k, w, r, cima, pie, Y, suelo: (u, s) => suelo(u, s) - y0, semilla, color, muro: mat(e.muro) }, piezas);
  });
  tejado(o, e, T, m);
}

// Una pared con los huecos abiertos de verdad: se corta en tiras verticales y cada tira, en los trozos que dejan libres los huecos
function dibuja(o, W, piezas) {
  const { e, k, w, r, cima, pie, Y, semilla } = W, L = w.l, huecos = [], panos = [[0, L, pie - 1, 99, W.muro, W.color]], encima = [];
  for (const p of piezas) {
    const [tipo, a, b, c, d, x] = p;
    if (tipo === 'muro') panos.push([0, L, pie - 1, 99, mat(a), b ?? 0xffffff]);
    else if (tipo === 'porche') { panos.push([a * L, b * L, c === null ? pie - 1 : Y(c, a * L), Y(d, a * L), 'nada', 0]); if (x !== 'nada') encima.push(p); }
    else if (tipo === 'pano') panos.push([a * L, b * L, c === null ? pie - 1 : Y(c, a * L), d === null ? 99 : Y(d, a * L), mat(x), p[6] ?? 0xffffff]);
    else if (HUECOS[tipo]) { const u = a * L, y = Y(b, u); huecos.push({ tipo, u, x0: Math.max(.05, u - c / 2), x1: Math.min(L - .05, u + c / 2), y0: y, y1: y + d, o: { ...e.hueco, ...x } }); } else encima.push(p);
  }
  const cortes = new Set([0, L]); for (const h of huecos) cortes.add(h.x0).add(h.x1); for (const [a, b] of panos) cortes.add(Math.max(0, a)).add(Math.min(L, b));
  const N = 64; let antes = null; for (let i = 0; i < N; i++) { const a = cima(i / N * L), b = cima((i + .5) / N * L), c = cima((i + 1) / N * L), quiebra = Math.abs(a + c - 2 * b) > .004; if (quiebra && !antes) { let p = i / N * L, q = (i + 1) / N * L; const pa = (cima(p + .001) - a) / .001, pc = (c - cima(q - .001)) / .001; cortes.add(Math.abs(pa - pc) > .01 ? Math.min(q, Math.max(p, p + (c - a - pc * (q - p)) / (pa - pc))) : p); } antes = quiebra; } // donde cambia de pendiente el tejado
  const xs = [...cortes].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > .004), uv = ([x, y], t) => [x + k * 7.3 + semilla * (LADO[t] || 0), y];
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], q = (a + b) / 2, ta = cima(a + 1e-4), tb = cima(b - 1e-4), tope = Math.min(ta, tb), hs = huecos.filter(h => h.x0 < q && h.x1 > q), ps = panos.filter(p => p[0] < q && p[1] > q);
    const ys = [pie, ...hs.flatMap(h => [h.y0, h.y1]), ...ps.flatMap(p => [p[2], p[3]])].filter(y => y >= pie && y < tope - .02).sort((x, y) => x - y); let desde = null, mt = null;
    const echa = (y, ultimo) => { if (!mt) return; if (mt[4] === 'nada') { mt = null; return; } const pts = [[a, desde], [b, desde], [b, ultimo ? tb : y], [a, ultimo ? ta : y]]; o.poli(mt[4], pts.map(([x, y]) => [x, y, 0]), mt[5], pts.map(p => uv(p, mt[4]))); mt = null; };
    ys.forEach((y, j) => { const fin = j === ys.length - 1 ? tope : ys[j + 1], c = (y + fin) / 2; if (fin - y < .003) return; const libre = !hs.some(h => h.y0 < c && h.y1 > c), p = libre ? ps.filter(p => p[2] < c && p[3] > c).pop() : null; if (p !== mt) { echa(y); if (p) { mt = p; desde = y; } } }); echa(0, true);
  }
  for (const h of huecos) { const p = panos.filter(p => p[0] < h.u && p[1] > h.u && p[2] < h.y1 && p[3] > h.y1).pop(); HUECOS[h.tipo](o, W, h, p); }
  for (const [tipo, ...x] of encima) { if (!ENCIMA[tipo]) throw new Error('Pieza desconocida: ' + tipo); ENCIMA[tipo](o, W, ...x); }
  if (e.esquinas !== undefined) for (const l of [0, 1]) for (let y = pie, i = 0; y < cima(l * L) - .05; y += .3, i++) { const a = (i + l + k) % 2 ? .28 : .46, h = Math.min(.285, cima(l * L) - y), x0 = l ? L - a : 0, c = typeof e.esquinas === 'number' ? e.esquinas : PIEDRA, t = .92 + (i * .37 % 1) * .16; o.poli('lisa', [[x0, y, .012], [x0 + a, y, .012], [x0 + a, y + h, .012], [x0, y + h, .012]], [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(v => v ** 2.2 * t)); } // sillares de esquina
}
const lamas = (o, x0, x1, y0, y1, z, c, depie, n = 1) => { const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; o.poli('lama', q.map(([u, v]) => [u, v, z]), c, q.map(([u, v]) => depie ? [v, u * n] : [u, v * n])); };
// El grueso del muro alrededor de un hueco
function jambas(o, { x0: u, x1: v, y0: a, y1: h }, z, mt, c) { const q = (p) => o.poli(mt, p, c); q([[u, a, 0], [u, a, z], [u, h, z], [u, h, 0]]); q([[v, a, z], [v, a, 0], [v, h, 0], [v, h, z]]); q([[u, a, 0], [v, a, 0], [v, a, z], [u, a, z]]); q([[u, h, z], [v, h, z], [v, h, 0], [u, h, 0]]); }
function recerco(o, { x0, x1, y0, y1, o: q }, abajo) { // losas de piedra o banda pintada; `dientes`, sillares alternos
  const c = q.r; if (c === undefined || c === null) return; const a = q.ra ?? .17, w = x1 - x0, x = (x0 + x1) / 2, s = .035; o.caja('lisa', x, y1, s / 2, w + a * 2 + (q.dintel ?? 0), q.rd ?? a * 1.15, s, c); if (abajo) o.caja('lisa', x, y0 - .13, .05, w + a * 1.6, .13, .1, q.alf ?? c, true);
  for (const l of [-1, 1]) if (q.dientes) for (let i = 0, y = y0 - .1; y < y1 - .02; y += .28, i++) { const d = i % 2 ? a : a * 1.9, h = Math.min(.27, y1 - y); o.caja('lisa', l < 0 ? x0 - d / 2 : x1 + d / 2, y, s / 2, d, h, s, c); } else o.caja('lisa', l < 0 ? x0 - a / 2 : x1 + a / 2, y0 - (abajo ? .13 : 0), s / 2, a, y1 - y0 + (abajo ? .13 : 0), s, c);
}
const baranda = (o, x0, x1, y, z, c, alto = .95, paso = .13, g = .02) => { const w = x1 - x0, x = (x0 + x1) / 2; for (const h of [.08, alto - .04]) o.caja('lisa', x, y + h, z, w, .04, .04, c, true); for (let i = 0, n = Math.max(1, Math.round(w / paso)); i <= n; i++) o.caja('lisa', x0 + i * w / n, y + .08, z, g, alto - .1, g, c); };
const baranda2 = (o, x, y, z0, z1, c, alto = .95, paso = .13, g = .02) => { const w = z1 - z0, z = (z0 + z1) / 2; for (const h of [.08, alto - .04]) o.caja('lisa', x, y + h, z, .04, .04, w, c, true); for (let i = 1, n = Math.max(1, Math.round(w / paso)); i < n; i++) o.caja('lisa', x, y + .08, z0 + i * w / n, g, alto - .1, g, c); };
// Antepecho de tablas recortadas, con un dedo de luz entre una y otra
const tablero = (o, x0, x1, y, z, c, alto = .95) => { const w = x1 - x0, n = Math.max(1, Math.round(w / .2)), a = w / n; for (const h of [.06, alto - .06]) o.caja('lisa', (x0 + x1) / 2, y + h, z, w, .07, .09, c, true); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * a; for (const [h, l, k] of [[.1, .2, .84], [.3, .12, .55], [.42, .16, .84], [.58, .12, .55], [.7, .3, .84]]) o.caja('lisa', x, y + h * (alto - .05), z, a * k, l * (alto - .05), .035, c); } };
// Huecos: [tipo, u, y, ancho, alto, { m: marco, r: recerco, p: persiana bajada de 0 a 1, pc: su color, reja, rombos: color de la celosía cruzada, contra: color de las contraventanas, abiertas, h: hojas, t: travesaño, f: fondo del hueco }]
function ventana(o, W, h, p) {
  const { x0, x1, y0, y1, o: q } = h, z = -(q.f ?? .15), w = x1 - x0, al = y1 - y0, x = (x0 + x1) / 2, c = q.m ?? MARCO, g = q.g ?? .065; jambas(o, h, z, q.r !== undefined && q.r !== null ? 'lisa' : p?.[4] ?? 'revoco', q.r ?? p?.[5] ?? 0xffffff); recerco(o, h, true);
  const s = W.r(), tinte = s < .25 ? [3.1, 2.9, 2.6] : s < .4 ? [1.9, 1.8, 1.7] : [1, 1, 1]; o.poli('vidrio', [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tinte);
  for (const y of [y0, y1 - g]) o.caja('lisa', x, y, z + .02, w, g, .05, c, true); for (let i = 0, n = q.h ?? (w > .75 ? 2 : 1); i <= n; i++) o.caja('lisa', Math.min(x1 - g / 2, Math.max(x0 + g / 2, x0 + i * w / n)), y0, z + .02, g, al, .05, c); if (q.t) o.caja('lisa', x, y0 + al * q.t, z + .02, w, g * .7, .05, c);
  const baja = q.p ?? 0; if (baja > 0) lamas(o, x0 + .02, x1 - .02, y1 - al * baja, y1, z + .055, q.pc ?? 0xe4e0d4, false);
  if (q.contra !== undefined) { const n = w > .7 ? 2 : 1; for (let i = 0; i < n; i++) { const a = x0 + i * w / n, b = a + w / n; if (q.abiertas) { const l = i ? 1 : -1, u = l < 0 ? x0 - w / n - .02 : x1 + .02; o.caja('lisa', u + w / n / 2, y0, .05, w / n, al, .035, q.contra); lamas(o, u + .05, u + w / n - .05, y0 + .07, y1 - .07, .07, q.contra, false, 1.6); } else { o.caja('lisa', (a + b) / 2, y0, z + .07, w / n - .02, al, .04, q.contra); lamas(o, a + .07, b - .07, y0 + .08, y1 - .08, z + .095, q.contra, !!q.tablas, q.tablas ? 1 : 1.6); } } }
  if (q.rombos !== undefined) { const a = x0 - .22, b = x1 + .22, u = y0 - .5, v = y1 + .15, L = v - u, g = .012; for (let i = -Math.ceil(L / .17); a + i * .17 < b; i++) for (const d of [1, -1]) { const p = a + i * .17, s0 = Math.max(0, a - p), s1 = Math.min(L, b - p); if (s1 - s0 < .05) continue; const Q = (s, l) => [d > 0 ? p + s + l : a + b - p - s + l, u + s, .05 + d * .006]; o.poli('lisa', [Q(s0, -g), Q(s0, g), Q(s1, g), Q(s1, -g)], q.rombos); } }
  if (q.reja !== undefined) { const c = q.reja === true ? HIERRO : q.reja, n = Math.max(2, Math.round(w / .13)), zr = q.bombea ? .16 : -.03; for (let i = 0; i <= n; i++) o.caja('lisa', x0 + .01 + i * (w - .02) / n, y0, zr, .016, al, .016, c); for (let i = 0, k = Math.max(2, Math.round(al / .5)); i <= k; i++) o.caja('lisa', x, y0 + .02 + i * (al - .06) / k, zr, w, .016, .022, c); if (q.bombea) for (const l of [x0, x1]) for (const y of [y0, y1 - .03]) o.caja('lisa', l, y, .07, .02, .02, .2, c); }
}
function puerta(o, W, h, p) {
  const { x0, x1, y0, y1, o: q } = h, z = -(q.f ?? .17), w = x1 - x0, al = y1 - y0, x = (x0 + x1) / 2, c = q.c ?? 0x5a3b26, n = q.h ?? (w > 1.25 ? 2 : 1); jambas(o, h, z, q.r !== undefined && q.r !== null ? 'lisa' : p?.[4] ?? 'revoco', q.r ?? p?.[5] ?? 0xffffff); recerco(o, h);
  o.poli('lisa', [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c); for (let i = 0; i < n; i++) { const a = x0 + i * w / n + .06, b = x0 + (i + 1) * w / n - .06, m = (a + b) / 2, v = q.vidrio ?? 0; if (q.tablas) lamas(o, a - .04, b + .04, y0 + .02, y1 - .04, z + .012, c, true); else if (v < .7) for (const [y, k] of v ? [[.1, 1 - v - .12]] : [[.08, .36], [.5, .42]]) o.caja('lisa', m, y0 + al * y, z + .015, b - a - .12, al * k, .03, c); if (v) { o.poli('vidrio', [[a + .05, y1 - al * v, z + .02], [b - .05, y1 - al * v, z + .02], [b - .05, y1 - .12, z + .02], [a + .05, y1 - .12, z + .02]], [1.3, 1.3, 1.3]); if (q.barras) for (let j = 1; j < 4; j++) o.caja('lisa', a + .05 + j * (b - a - .1) / 4, y1 - al * v, z + .035, .018, al * v - .12, .018, q.barras); } o.caja('lisa', i ? a + .03 : b - .03, y0 + 1, z + .03, .035, .13, .05, 0xa8a294); }
  if (q.poyo !== 0) o.caja('lisa', x, y0 - .12, .12, w + .3, .14, .4, q.poyo ?? 0xa9a397);
}
function garaje(o, W, h, p) { // `lamas`: de canto ('v'), tumbadas ('h') o nada
  const { x0, x1, y0, y1, o: q } = h, z = -(q.f ?? .16), c = q.c ?? 0x6d4a33, x = (x0 + x1) / 2; jambas(o, h, z, q.r !== undefined && q.r !== null ? 'lisa' : p?.[4] ?? 'revoco', q.r ?? p?.[5] ?? 0xffffff); recerco(o, h);
  lamas(o, x0, x1, y0, y1 - (q.vidrio ?? 0), z, c, q.lamas !== 'h', q.lamas === 'h' ? .6 : 1); if (q.vidrio) { o.poli('vidrio', [[x0, y1 - q.vidrio, z], [x1, y1 - q.vidrio, z], [x1, y1, z], [x0, y1, z]]); for (let i = 1; i < 5; i++) o.caja('lisa', x0 + i * (x1 - x0) / 5, y1 - q.vidrio, z + .01, .05, q.vidrio, .04, c); }
  if (q.base) o.poli('lisa', [[x0, y0, z + .01], [x1, y0, z + .01], [x1, y0 + .45, z + .01], [x0, y0 + .45, z + .01]], q.base); for (const u of [x0 + .05, x, x1 - .05]) o.caja('lisa', u, y0, z + .02, .08, y1 - y0, .05, q.cerco ?? c); o.caja('lisa', x, y1 - .1, z + .02, x1 - x0, .1, .05, q.cerco ?? c, true);
}
function balcon(o, W, h, p) { // ventana hasta el suelo con su balcón: `b`, ancho de la losa; `d`, lo que vuela
  ventana(o, W, { ...h, o: { t: .3, ...h.o, r: h.o.r } }, p); const q = h.o, x = (h.x0 + h.x1) / 2, a = q.b ?? h.x1 - h.x0 + .7, d = q.d ?? .55, c = q.hierro ?? HIERRO, y = h.y0; o.caja('lisa', x, y - .16, d / 2, a, .13, d, q.losa ?? PIEDRA, true);
  baranda(o, x - a / 2 + .04, x + a / 2 - .04, y - .03, d - .05, c); for (const l of [-1, 1]) baranda2(o, x + l * (a / 2 - .04), y - .03, 0, d - .05, c); if (q.flores) for (let i = 0; i < a * 26; i++) { const t = .07 + W.r() * .1; o.caja('lisa', x + (W.r() - .5) * a, y + .55 + W.r() * .45, d + (W.r() - .3) * .2, t, t, t, [0xd4245a, 0xe0457a, 0xc21f3a, 0x3f6a2a, 0x4d7a33][W.r() * 5 | 0]); }
}
const HUECOS = { v: ventana, p: puerta, g: garaje, b: balcon };
const ENCIMA = {
  // Corredor de madera: de u0 a u1, suelo a `y`, hasta `alto`. Antepecho de barrotes, `macizo` o `calado` (tablas recortadas); `pc`, color de los postes
  corredor(o, { w, Y, pie }, u0, u1, y, alto, { c = 0x4a2a20, d = 1.05, postes = 4, macizo, calado, pc = c, baja, suelo = c, paso = .15 } = {}) {
    const a = u0 * w.l, b = u1 * w.l, x = (a + b) / 2, L = b - a, yy = Y(y, x); o.caja('lisa', x, yy - .14, d / 2, L, .14, d, suelo, true); for (let i = 0, n = Math.round(L / .8); i <= n; i++) o.caja('lisa', a + .06 + i * (L - .12) / n, yy - .28, d / 2, .1, .15, d + .06, c, true);
    if (calado) tablero(o, a, b, yy, d - .06, c); else if (macizo) lamas(o, a, b, yy, yy + .92, d - .03, c, true); else baranda(o, a, b, yy, d - .06, c, .95, paso, .045); o.caja('lisa', x, yy + .9, d - .06, L, .06, .09, c, true); for (const l of [a + .05, b - .05]) { baranda2(o, l, yy, 0, d - .06, c, .95, .15, .045); }
    for (let i = 0; i < postes; i++) o.caja('lisa', a + .07 + i * (L - .14) / (postes - 1), baja ? pie : yy, d - .06, .13, alto + (baja ? yy - pie : 0), .13, pc); o.caja('lisa', x, yy + alto - .14, d - .06, L, .14, .12, c, true);
  },
  // Hueco metido bajo la fachada, o terraza: de u0 a u1, suelo a `y` (null, el de la calle) y techo a `h`, `d` metros hacia dentro; material y color del fondo, y del techo. Lo que va en el fondo se pone con `caja` y la z en negativo
  porche(o, { w, Y, pie }, u0, u1, y, h, d, mt = 'revoco', c = 0xffffff, techo = 0xd9d5cb, { lados = [1, 1] } = {}) {
    const a = u0 * w.l, b = u1 * w.l, y0 = y === null ? pie : Y(y, a), y1 = Y(h, a), q = (m, p, k) => o.poli(m, p, k, m === 'lisa' ? undefined : p.map(([x, v, z]) => [x + z, v])); q(mt, [[a, y0, -d], [b, y0, -d], [b, y1, -d], [a, y1, -d]], c); if (lados[0]) q(mt, [[a, y0, 0], [a, y0, -d], [a, y1, -d], [a, y1, 0]], c); if (lados[1]) q(mt, [[b, y0, -d], [b, y0, 0], [b, y1, 0], [b, y1, -d]], c);
    q('lisa', [[a, y1, -d], [b, y1, -d], [b, y1, 0], [a, y1, 0]], techo); if (y !== null) q('lisa', [[a, y0, 0], [b, y0, 0], [b, y0, -d], [a, y0, -d]], 0xa8a399);
  },
  // Galería de cristales: [centro, y, ancho, alto, { c, d, n: paños, filas, zocalo }]
  galeria(o, { w, Y }, u, y, a, h, { c = MARCO, d = .8, n = 4, filas = 3, zocalo = .75, zc = c, costado = 2, viga } = {}) {
    const x = u * w.l, yy = Y(y, x), z0 = yy + zocalo; o.caja('lisa', x, yy - .12, d / 2, a + .06, .14, d + .03, viga ?? c, true); if (zocalo) o.caja('lisa', x, yy, d / 2, a, zocalo, d, zc); o.caja('vidrio', x, z0, d / 2, a - .05, h - zocalo, d - .05, 0xffffff); o.caja('lisa', x, yy + h - .1, d / 2, a + .04, .12, d + .03, c, true);
    for (let i = 0; i <= n; i++) o.caja('lisa', x - a / 2 + .04 + i * (a - .08) / n, z0, d - .02, .07, h - zocalo, .05, c); for (let j = 0; j <= filas; j++) o.caja('lisa', x, z0 + j * (h - zocalo - .06) / filas, d - .02, a, .05, .045, c);
    for (const l of [-1, 1]) { for (let i = 0; i < costado; i++) o.caja('lisa', x + l * (a / 2 - .02), z0, .03 + i * d / costado, .045, h - zocalo, .07, c); for (let j = 0; j <= filas; j++) o.caja('lisa', x + l * (a / 2 - .02), z0 + j * (h - zocalo - .06) / filas, d / 2, .045, .05, d, c); }
  },
  banda(o, { w, Y }, u0, u1, y, h, c = PIEDRA, s = .05) { const a = u0 * w.l, b = u1 * w.l; o.caja('lisa', (a + b) / 2, Y(y, (a + b) / 2), s / 2, b - a, h, s, c, true); },
  zocalo(o, { w, pie }, h, c, s = .04, m = 'revoco') { o.caja(m, w.l / 2, pie, s / 2, w.l + s * 2, h - pie, s, c); },
  caja(o, { w, Y }, u, y, z, a, h, d, c, m = 'lisa') { const x = u * w.l; o.caja(m, x, Y(y, x), z + d / 2, a, h, d, c, true); },
  bajante(o, { w, cima, pie }, u, c = 0x5d6164) { const x = u * w.l; o.caja('lisa', x, pie, .07, .085, cima(x) - pie - .25, .085, c); o.caja('lisa', x, cima(x) - .3, .22, .085, .085, .38, c, true); },
  balaustrada(o, { w, Y }, u0, u1, y, c = 0xf1eee4, z = -.1) { const a = u0 * w.l, b = u1 * w.l, yy = Y(y, a), L = b - a; for (const h of [0, .78]) o.caja('lisa', (a + b) / 2, yy + h, z, L, .1, .22, c, true); for (let i = 0, n = Math.round(L / .25); i <= n; i++) o.torno('lisa', a + .08 + i * (L - .16) / n, yy + .1, z, [[.05, 0], [.075, .16], [.04, .42], [.055, .68]], c, 6); },
  tablero(o, { w, Y }, u0, u1, y, c, alto, z = -.08) { tablero(o, u0 * w.l, u1 * w.l, Y(y, u0 * w.l), z, c, alto); },
  // Barandilla de un balcón: de u0 a u1 sobre `y`, a `d` metros de la pared y con sus dos vueltas
  barandilla(o, { w, Y }, u0, u1, y, d, c = HIERRO, alto = .95) { const a = u0 * w.l, b = u1 * w.l, yy = Y(y, a); baranda(o, a, b, yy, d - .03, c, alto); if (d > .2) for (const x of [a, b]) baranda2(o, x, yy, 0, d - .03, c, alto); },
  // La misma, de forja: barrotes finos entre pilastrillas, con una panza de aros a media altura
  forja(o, { w, Y }, u0, u1, y, d, alto = .98, c = NEGRO) {
    const a = u0 * w.l, b = u1 * w.l, yy = Y(y, a), L = b - a, n = Math.round(L / .26); baranda(o, a, b, yy, d - .03, c, alto, .13, .016); if (d > .2) for (const x of [a, b]) baranda2(o, x, yy, 0, d - .03, c, alto, .13, .016);
    for (let i = 0; i < n; i++) { const x = a + (i + .5) * L / n; for (let k = 0; k < 8; k++) { const p = k * Math.PI / 4, q = p + Math.PI / 4, P = (r, v) => [x + Math.cos(v) * r, yy + alto * .5 + Math.sin(v) * r * 1.3, d + .002]; o.poli('lisa', [P(.085, p), P(.115, p), P(.115, q), P(.085, q)], c); } } for (let x = a, k = Math.max(1, Math.round(L / 2)), i = 0; i <= k; i++) o.caja('lisa', x + i * L / k, yy, d - .03, .05, alto + .08, .05, c);
  },
  // Antepecho de celosía: de u0 a u1, `alto` sobre `y`, listones cruzados entre dos pasamanos
  celosia(o, { w, Y }, u0, u1, y, alto, c, fondo) {
    const a = u0 * w.l, b = u1 * w.l, y0 = Y(y, a), L = b - a, z = -.05, g = .018; if (fondo !== undefined) o.caja('lisa', (a + b) / 2, y0, z - .05, L, alto, .02, fondo, true); for (const h of [0, alto - .07]) o.caja('lisa', (a + b) / 2, y0 + h, z, L, .07, .07, c, true); for (let i = 0, n = Math.max(1, Math.round(L / 1.3)); i <= n; i++) o.caja('lisa', a + i * L / n, y0, z, .06, alto, .07, c);
    for (let i = -Math.ceil(alto / .18); i * .18 < L; i++) for (const d of [1, -1]) { const p = i * .18, s0 = Math.max(0, -p), s1 = Math.min(alto, L - p); if (s1 - s0 < .05) continue; const Q = (s, l) => [d > 0 ? a + p + s + l : b - p - s + l, y0 + s, z + .02 + d * .005]; o.poli('lisa', [Q(s0, -g), Q(s0, g), Q(s1, g), Q(s1, -g)], c); }
  },
  // Macetas colgadas de una barandilla que está a `z` de la pared
  flores(o, W, u0, u1, y, z) { const { w, Y } = W, a = u0 * w.l, b = u1 * w.l, yy = Y(y, a), n = Math.round((b - a) / .75); for (let i = 0; i < n; i++) { const x = a + (i + .5) * (b - a) / n; o.caja('lisa', x, yy, z + .1, .5, .15, .18, 0x8a5a3c, true); for (let k = 0; k < 15; k++) { const s = .07 + W.r() * .1; o.caja('lisa', x + (W.r() - .5) * .6, yy + .1 + W.r() * .24, z + .1 + (W.r() - .4) * .24, s, s, s, [0xd4245a, 0xe0457a, 0xc21f3a, 0x3f6a2a, 0x4d7a33][W.r() * 5 | 0]); } } },
  // Frontón sobre un porche: [centro, y, ancho, lo que sale], con sus dos faldones de pizarra
  fronton(o, { w, Y }, u, y, a, d, c = PIEDRA, h = a * .32) {
    const x = u * w.l, yy = Y(y, x), s = .25, k = h * (a / 2 + s) / (a / 2); o.poli('lisa', [[x - a / 2, yy, d], [x + a / 2, yy, d], [x, yy + h, d]], c); o.poli('lisa', [[x - a / 2, yy, 0], [x + a / 2, yy, 0], [x + a / 2, yy, d], [x - a / 2, yy, d]], c);
    for (const l of [-1, 1]) { const q = [[x + l * (a / 2 + s), yy + h - k, d + .2], [x, yy + h + .06, d + .2], [x, yy + h + .06, -1.2], [x + l * (a / 2 + s), yy + h - k, -1.2]]; o.poli('teja', l > 0 ? [q[0], q[3], q[2], q[1]] : q); o.poli('lisa', (l > 0 ? [q[0], q[3], q[2], q[1]] : q).map(([a, b, c]) => [a, b - .08, c]).reverse(), 0x6b5a48); }
  },
  columnas(o, { w, Y }, us, z, y0, y1, c = PIEDRA) { for (const u of us) { const x = u * w.l, a = Y(y0, x), h = Y(y1, x) - a; o.caja('lisa', x, a, z, .46, .26, .46, c); o.torno('lisa', x, a + .26, z, [[.2, 0], [.2, .06], [.155, .12], [.135, h - .56], [.17, h - .5], [.15, h - .44]], c, 12); o.caja('lisa', x, a + h - .2, z, .4, .2, .4, c, true); } }, // de piedra, con basa y capitel
  baranda(o, { w, Y }, u0, u1, y, c, alto) { baranda(o, u0 * w.l, u1 * w.l, Y(y, u0 * w.l), -.05, c, alto); },
  cable(o, { w, Y }, y, u0 = 0, u1 = 1) { o.caja('lisa', (u0 + u1) / 2 * w.l, Y(y, w.l / 2), .03, (u1 - u0) * w.l, .03, .03, NEGRO, true); },
  farol(o, { w, Y }, u, y) { const x = u * w.l, yy = Y(y, x); o.caja('lisa', x, yy, .3, .05, .05, .62, 0x8d9194, true); o.caja('luz', x, yy - .07, .6, .17, .1, .36, 0xfff0cf, true); o.caja('lisa', x, yy + .02, .6, .2, .05, .4, 0x8d9194, true); },
  // Tejadillo: [centro, y, ancho, vuelo, material]
  tejadillo(o, { w, Y }, u, y, a, d, mt = 'teja', c = 0xffffff, palos = 0x5b3b28) {
    const x = u * w.l, yy = Y(y, x), b = yy - d * .4; o.poli(mt, [[x - a / 2, b + .09, d], [x + a / 2, b + .09, d], [x + a / 2, yy + .09, 0], [x - a / 2, yy + .09, 0]], c); o.poli('lisa', [[x - a / 2, yy, 0], [x + a / 2, yy, 0], [x + a / 2, b, d], [x - a / 2, b, d]], palos); o.caja('lisa', x, b, d, a, .1, .03, palos, true);
    for (const l of [-1, 1]) { const q = [[x + l * a / 2, b, d], [x + l * a / 2, yy, 0], [x + l * a / 2, yy + .09, 0], [x + l * a / 2, b + .09, d]]; o.poli('lisa', l < 0 ? q.reverse() : q, palos); }
  },
  pies(o, { w, suelo, Y }, us, z, y, c = 0x5b3b28, g = .14, mt = 'lisa') { for (const u of us) { const x = u * w.l, b = suelo(x, z) - .4; o.caja(mt, x, b, z, g, Y(y, x) - b, g, c); } }, // pies derechos desde el suelo hasta `y`
  // Escalera pegada a la pared: arriba en [u, y], baja hacia `lado` (1 derecha, -1 izquierda) hasta el suelo; con lado 0, de frente
  escalera(o, { w, Y, suelo }, u, y, lado, { a = 1.05, c = 0xb1aa9c, m = 'lisa', baranda: h, rellano = 1.1, ch = .18, hu = .28, z = 0 } = {}) {
    const x = u * w.l, yy = Y(y, x), fondo = (q, s) => suelo(q, s) - .5; { const b = fondo(x, z + a / 2); o.caja(m, x, b, z + a / 2, rellano, yy - b, a, c); } if (h !== undefined) { if (lado) baranda(o, x - rellano / 2, x + rellano / 2, yy, z + a - .03, h, .9, .15); else for (const l of [-1, 1]) baranda2(o, x + l * rellano / 2, yy, z, z + a, h, .9, .15); }
    for (let i = 0; i < 40; i++) { const t = lado ? x + lado * (rellano / 2 + (i + .5) * hu) : x, s = lado ? z + a / 2 : z + a + (i + .5) * hu, alto = yy - (i + 1) * ch, g = suelo(t, s); if (alto < g + .04) break; const b = fondo(t, s); if (lado) o.caja(m, t, b, s, hu, alto - b, a, c); else o.caja(m, t, b, s, rellano, alto - b, hu, c);
      if (h !== undefined) for (const l of lado ? [1] : [-1, 1]) { const X = lado ? t : x + l * (rellano / 2 - .03), Z = lado ? z + a - .03 : s; o.caja('lisa', X, alto, Z, .03, .9, .03, h); o.caja('lisa', X, alto + .86, Z, lado ? hu + .01 : .04, .05 + ch * .6, lado ? .04 : hu + .01, h, true); } }
  },
};

function tejado(o, e, T, m) {
  o.origen(0, 0, 0, 0); const madera = e.madera ?? 0x6b4a34, g = HOJA;
  for (const { pts, lado } of T.faldones) { const P = pts.map(([x, z, y]) => [x, y, z]); o.poli(e.cubre ?? 'teja', P, e.ctinte ?? 0xffffff); o.poli('lisa', P.map(([x, y, z]) => [x, y - g, z]).reverse(), madera); }
  const n = T.borde.length, canto = (a, b, c = 0x3f3a36) => o.poli('lisa', [[a[0], a[2] - g, a[1]], [b[0], b[2] - g, b[1]], [b[0], b[2], b[1]], [a[0], a[2], a[1]]], c); // el canto del tejado, todo alrededor
  T.borde.forEach((p, i) => {
    const q = T.borde[(i + 1) % n], w = T.muros[i], alero = T.faldones.some(f => f.lado === i); if (T.vuelo(i) < .02 && !alero) return;
    if (alero) canto(p, q); else { const [L, R, yc] = T.punta, c = Math.hypot(p[0] - L[0], p[1] - L[1]) + Math.hypot(q[0] - L[0], q[1] - L[1]) < Math.hypot(p[0] - R[0], p[1] - R[1]) + Math.hypot(q[0] - R[0], q[1] - R[1]) ? L : R; const pts = [p, T.dentro[i], [c[0], c[1], c[2] ?? yc], T.dentro[(i + 1) % n], q]; for (let k = 1; k < 5; k++) if (Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) > .01) canto(pts[k - 1], pts[k]); } // hastial: sube a la cumbrera y baja
    if (!alero) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), v = T.vuelo(i), llano = Math.abs(p[2] - q[2]) < .05;
    if (e.canalon !== undefined && llano && !(e.sincanalon || []).includes(i)) { o.origen((p[0] + q[0]) / 2, p[2] - g - .02, (p[1] + q[1]) / 2, Math.atan2(w.f[0], w.f[1])); o.caja('lisa', 0, 0, .06, l, .12, .12, e.canalon, true); o.origen(0, 0, 0, 0); }
    if (e.canes !== undefined && llano && v > .2) for (let k = Math.max(1, Math.round(l / .62)), j = 0; j <= k; j++) { // cabezas de las vigas, con la misma caída que el tejado
      const t = (j * (l - .3) / k + .15) / l, P = (s, h, d) => { const x = p[0] + (q[0] - p[0]) * t - w.f[0] * d + w.t[0] * s, z = p[1] + (q[1] - p[1]) * t - w.f[1] * d + w.t[1] * s; return [x, T.altura(p[0] + (q[0] - p[0]) * t - w.f[0] * d, p[1] + (q[1] - p[1]) * t - w.f[1] * d) - g - h, z]; }, a = .05, b = v + .05;
      o.poli('lisa', [P(-.045, .13, a), P(.045, .13, a), P(.045, 0, a), P(-.045, 0, a)], e.canes); o.poli('lisa', [P(.045, .13, a), P(.045, .13, b), P(.045, 0, b), P(.045, 0, a)], e.canes); o.poli('lisa', [P(-.045, .13, b), P(-.045, .13, a), P(-.045, 0, a), P(-.045, 0, b)], e.canes); o.poli('lisa', [P(-.045, .13, b), P(.045, .13, b), P(.045, .13, a), P(-.045, .13, a)], e.canes);
    }
  });
  const [L, R, yc] = T.punta, l = Math.hypot(R[0] - L[0], R[1] - L[1]); if (l > .5 && T.faldones.length > 1 && (L[2] ?? yc) === (R[2] ?? yc)) { o.origen((L[0] + R[0]) / 2, (L[2] ?? yc) - .03, (L[1] + R[1]) / 2, -Math.atan2(R[1] - L[1], R[0] - L[0])); o.caja('lisa', 0, 0, 0, l, .07, .24, e.caballete ?? 0x5c5f63); } // caballete
  const fi = T.caja.fi; for (const [x, z, a, d, alto, c = 0x4f5356, mt = 'laja'] of e.chimeneas || []) { const y = T.altura(x, z) - .5; o.origen(x, y, z, fi); o.caja(mt, 0, 0, 0, a, alto - y - .22, d, c); o.caja('lisa', 0, alto - y - .22, 0, a + .14, .07, d + .14, 0x6f6a64, true); for (const i of [-1, 1]) for (const j of [-1, 1]) o.caja('lisa', i * (a / 2 - .07), alto - y - .15, j * (d / 2 - .07), .1, .1, .1, 0x6f6a64); o.caja('lisa', 0, alto - y - .05, 0, a + .1, .06, d + .1, 0x5b5e61, true); }
  for (const [x, z, a, h, c = 0xe3d3b2] of e.buhardas || []) { const f = T.muros[0].f, b = T.altura(x, z); o.origen(x, b - .6, z, fi); o.caja('lisa', 0, 0, -.9, a, h + .6, 1.8, c); o.caja('vidrio', 0, .72, -.02, a - .3, h - .3, .08, 0xffffff); for (const l of [-1, 1]) { const q = [[l * (a / 2 + .2), h + .55, .15], [0, h + .55 + a * .32, .15], [0, h + .55 + a * .32, -2.4], [l * (a / 2 + .2), h + .55, -2.4]]; o.poli('teja', l > 0 ? [q[0], q[3], q[2], q[1]] : q); } o.poli('lisa', [[-a / 2, h + .5, .02], [a / 2, h + .5, .02], [0, h + .5 + a * .3, .02]], c); }
}

// Lo que hay suelto por la calle y no es una tapia corrida: [tipo, …], en coordenadas del mundo
export const PIEZAS = {
  // Tablones sobre pies: puntos, alto, cuántos, color, el de los pies y canto de cada uno
  tablas(o, m, puntos, alto, n = 2, c = 0x6b4630, pies = 0x5a4634, t = .16) {
    for (const [a, b, L, fi] of tramos(puntos, 2.2)) { const ya = m.altura(...a), yb = m.altura(...b); o.origen(a[0], ya, a[1], fi); o.caja('lisa', 0, -.3, 0, .12, alto + .34, .12, pies);
      for (let i = 0; i < n; i++) { const y = alto * (i + 1) / n - t - .01, d = yb - ya; for (const s of [1, -1]) { const q = [[0, y, s * .025], [L, y + d, s * .025], [L, y + d + t, s * .025], [0, y + t, s * .025]]; o.poli('lisa', s > 0 ? q : q.reverse(), c); } o.poli('lisa', [[0, y + t, .025], [L, y + d + t, .025], [L, y + d + t, -.025], [0, y + t, -.025]], c); } }
    const u = puntos[puntos.length - 1]; o.origen(u[0], m.altura(...u), u[1], 0); o.caja('lisa', 0, -.3, 0, .12, alto + .34, .12, pies);
  },
  // Pilón de agua: centro, lados, giro y alto del borde
  pilon(o, m, x, z, a, b, ang, alto = .55, c = 0xa9a498) { const y = m.altura(x, z); o.origen(x, y, z, -ang); for (const l of [-1, 1]) { o.caja('sillar', 0, -.5, l * (b / 2 - .15), a, alto + .5, .3, c); o.caja('sillar', l * (a / 2 - .15), -.5, 0, .3, alto + .5, b - .6, c); } const w = [[-a / 2 + .3, b / 2 - .3], [a / 2 - .3, b / 2 - .3], [a / 2 - .3, -b / 2 + .3], [-a / 2 + .3, -b / 2 + .3]]; o.poli('vidrio', w.map(([p, q]) => [p, alto - .14, q]), [1.1, 1.7, 1.2]); },
  // Peldaños entre dos puntos del terreno
  grada(o, m, x0, z0, x1, z1, ancho = 1.1, c = 0xb1aa9c, mt = 'lisa') { const ya = m.altura(x0, z0), yb = m.altura(x1, z1), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(Math.abs(yb - ya) / .18)), fi = -Math.atan2(z1 - z0, x1 - x0); o.origen(x0, 0, z0, fi); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = ya + (yb - ya) * (yb > ya ? (i + 1) / n : i / n), g = m.altura(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); o.caja(mt, t * L, Math.min(g, y) - .4, 0, L / n + .01, Math.max(g + .03, y) - Math.min(g, y) + .4, ancho, c); } },
  // Escalera al aire, del suelo en el primer punto hasta `alto` más arriba en el segundo (o desde `base`), con barandilla a un lado
  peldanos(o, m, x0, z0, x1, z1, alto, ancho = 1, c = 0xb1aa9c, hierro = HIERRO, base = 0) { const g = m.altura(x0, z0) + base, L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(alto / .19), fi = -Math.atan2(z1 - z0, x1 - x0), d = L / n; o.origen(x0, 0, z0, fi); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = g + alto * (i + 1) / n, f = m.altura(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) - .4; o.caja('sillar', t * L, f, 0, d + .005, y - f, ancho, c); o.caja('lisa', t * L, y, ancho / 2 - .05, .025, .9, .025, hierro); }
    for (const h of [.45, .86]) { const b = (t, dy, dz) => [t * L, g + alto * t + h + dy, ancho / 2 - .05 + dz], F = [[0, .02], [1, .02], [1, -.02], [0, -.02]]; o.poli('lisa', F.map(([t, k]) => b(t, .05, k)), hierro); for (const k of [.02, -.02]) { const q = [b(0, 0, k), b(1, 0, k), b(1, .05, k), b(0, .05, k)]; o.poli('lisa', k > 0 ? q : q.reverse(), hierro); } } }, // pasamanos y barra, seguidos
  // Tractor: centro, giro y color; el morro mira hacia las x de su giro
  tractor(o, m, x, z, ang, c = 0x2f7a33) {
    o.origen(x, m.altura(x, z), z, -ang); const caja = (...a) => o.caja('lisa', ...a), rueda = (cx, cz, r, an) => { const P = (k, q, l) => [cx + Math.cos(k * Math.PI / 9) * q, r + Math.sin(k * Math.PI / 9) * q, cz + l * an / 2]; for (let k = 0; k < 18; k++) o.poli('lisa', [P(k, r, 1), P(k, r, -1), P(k + 1, r, -1), P(k + 1, r, 1)], 0x1b1b1b); for (const l of [1, -1]) for (const [q, col, d] of [[r, 0x1f1f1f, 1], [r * .55, 0xd9b52c, 1.05]]) { const p = Array.from({ length: 18 }, (_, k) => P(k, q, l * d)); o.poli('lisa', l > 0 ? p : p.reverse(), col); } };
    for (const l of [-1, 1]) { rueda(-.95, l * .85, .85, .48); rueda(1.3, l * .78, .55, .36); caja(-.95, 1.55, l * .85, 1.5, .08, .55, c); }
    caja(.95, .95, 0, 2.1, .75, .75, c); caja(1, .6, 0, 2, .4, .45, 0x2a2c2c); caja(-.75, .75, 0, 1.5, .9, 1.1, c); o.caja('vidrio', -.75, 1.65, 0, 1.45, 1.05, 1.2, [1.2, 1.2, 1.2]); caja(-.75, 2.68, 0, 1.6, .14, 1.35, c, true); for (const i of [-1, 1]) for (const l of [-1, 1]) caja(-.75 + i * .72, 1.6, l * .6, .07, 1.1, .07, 0x1d1f21); caja(.7, 1.7, .25, .07, .8, .07, 0x26282a);
  },
  // Caja suelta: centro, alto sobre el suelo, medidas, giro, color y material
  caja(o, m, x, z, y, a, h, b, ang, c, mt = 'lisa') { o.origen(x, m.altura(x, z), z, -ang); o.caja(mt, 0, y, 0, a, h, b, c, y > 0); },
  // Torre de alta tensión: centro, alto, ancho de la base, giro y a dónde van los tres cables por cada lado ([x, z, altitud])
  torre(o, m, x, z, h, a, ang, va = [], c = 0x8f969a) {
    const y = m.altura(x, z), C = Math.cos(ang), S = Math.sin(ang), P = (u, v, k) => [x + u * C - v * S, y + k, z + u * S + v * C]; o.origen(0, 0, 0, 0);
    const barra = (p, q, g) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = d > .3 ? [-(q[2] - p[2]) / d * g, (q[0] - p[0]) / d * g] : [g, 0]; for (const [i, j, k] of [[n[0], 0, n[1]], [0, d > .3 ? g : 0, d > .3 ? 0 : g]]) { const f = [[p[0] - i, p[1] - j, p[2] - k], [q[0] - i, q[1] - j, q[2] - k], [q[0] + i, q[1] + j, q[2] + k], [p[0] + i, p[1] + j, p[2] + k]]; o.poli('lisa', f, c); o.poli('lisa', f.slice().reverse(), c); } };
    const L = k => k < h * .6 ? a / 2 - (a / 2 - .7) * k / (h * .6) : .7 - .5 * (k - h * .6) / (h * .4), E = [[-1, -1], [1, -1], [1, 1], [-1, 1]], pisos = [0, .17, .31, .43, .52, .6, .68, .76, .84, .92, 1].map(t => t * h);
    pisos.slice(1).forEach((k, i) => { const b = pisos[i]; E.forEach(([u, v], j) => { const [s, t] = E[(j + 1) % 4]; barra(P(u * L(b), v * L(b), b - (i ? 0 : .5)), P(u * L(k), v * L(k), k), .06); barra(P(u * L(b), v * L(b), b), P(s * L(k), t * L(k), k), .035); barra(P(s * L(b), t * L(b), b), P(u * L(k), v * L(k), k), .035); }); });
    const puntas = [[-6, .7], [6, .78], [-4.5, .88]].map(([u, t]) => [u, t * h]); for (const [u, k] of puntas) { const s = Math.sign(u); for (const v of [-1, 1]) { barra(P(s * L(k), v * L(k), k), P(u, 0, k), .04); barra(P(s * L(k), v * L(k), k + 1.6), P(u, 0, k), .03); } barra(P(u, 0, k), P(u, 0, k - 1.5), .05); }
    for (const [X, Z, Y] of va) for (const [u, k] of puntas) { const p = P(u, 0, k - 1.5), q = [X + u * C, Y + k - h * .8, Z + u * S], D = Math.hypot(q[0] - p[0], q[2] - p[2]), f = D * .035; let w = p; for (let i = 1; i <= 16; i++) { const t = i / 16, n = [0, 1, 2].map(j => p[j] + (q[j] - p[j]) * t); n[1] -= 4 * f * t * (1 - t); barra(w, n, .018); w = n; } }
  },
  // Cubierta ligera sobre pies: centro, lados, giro, alto delante y detrás
  cobertizo(o, m, x, z, a, b, ang, h0, h1, c = 0x8a8d8c, pies = 0x7d6b55) { const y = m.altura(x, z); o.origen(x, y, z, -ang); const q = [[-a / 2, h0, b / 2], [a / 2, h0, b / 2], [a / 2, h1, -b / 2], [-a / 2, h1, -b / 2]]; o.poli('lisa', q, c); o.poli('lisa', q.map(([p, h, r]) => [p, h - .06, r]).reverse(), c); for (const i of [-1, 1]) for (const [h, j] of [[h0, 1], [h1, -1]]) o.caja('lisa', i * (a / 2 - .15), -.4, j * (b / 2 - .15), .12, h + .36, .12, pies); },
};
// Una línea quebrada, en trozos de `paso` metros como mucho: [desde, hasta, largo, giro]
export function tramos(puntos, paso = 3) { const r = []; for (let i = 1; i < puntos.length; i++) { const a = puntos[i - 1], d = resta(puntos[i], a), L = largo(d), n = Math.max(1, Math.round(L / paso)); for (let k = 0; k < n; k++) r.push([[a[0] + d[0] * k / n, a[1] + d[1] * k / n], [a[0] + d[0] * (k + 1) / n, a[1] + d[1] * (k + 1) / n], L / n, -Math.atan2(d[1], d[0])]); } return r; }

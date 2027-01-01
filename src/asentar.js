// Coloca sobre el mundo las calles anotadas a mano (elpuente.js, sanmiguel.js): edificios, suelos y todo aquello con lo que se puede chocar. Sin dependencia de Three.js.
import { azar } from './mundo.js';
import { medida, dentro, tramos } from './casa.js';

const VACIO = Object.fromEntries(['edificios', 'firmes', 'calles', 'cierres', 'pilares', 'arboles', 'coches', 'farolas', 'postes', 'contenedores', 'sombrillas', 'macetas', 'bancos', 'senales', 'marcas', 'pintura', 'quita', 'llanos', 'piezas', 'claros'].map(k => [k, []]));
// Cuánto de metido está un punto dentro de un polígono: metros hasta el borde, en negativo si cae fuera
export function metido(pts, x, z) {
  let dentro = false, d = 1e9; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [ax, az] = pts[a], [bx, bz] = pts[b]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) dentro = !dentro; const ux = bx - ax, uz = bz - az, f = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - ax - ux * f, z - az - uz * f)); }
  return dentro ? d : -d;
}
export function asentar(mundo, datos) {
  const D = { ...VACIO, ...datos }, ruta = mundo.rutas.find(r => r.id === D.ruta), v = ruta.via, r = azar(77), o = { D, v, casas: [], cierres: [], arboles: [], coches: [], sendas: [] };
  mundo.calles.push(o); if (D.atajo) o.atajo = Object.assign(mundo.atajar(v, D.atajo), { suelo: D.atajo.suelo, tinte: D.atajo.tinte, asfalto: D.atajo.asfalto });
  const sitio = (s, lat) => { if (s < 0 || Math.abs(lat) > 150) return enMundo(s, lat); const p = mundo.anotado(v, s, lat); p.y = mundo.altura(p.x, p.z); p.fi = lat > 0 ? Math.atan2(p.tz, -p.tx) : Math.atan2(-p.tz, p.tx); return p; }; // fi: giro que mira a la calzada
  const enMundo = (x, z) => { // con la primera cifra negativa, o la segunda de más de 150 metros, es un punto del mundo, [este, sur], y mira a la calle más cercana de las que no son carretera
    let d = 1e9, a = x, b = z; for (const puntos of [...D.calles.map(c => c.puntos), D.atajo?.filas]) for (const [[ax, az], [bx, bz]] of puntos ? tramos(puntos, 1) : []) { const k = Math.hypot(ax - x, az - z); if (k < d) { d = k; a = (ax + bx) / 2; b = (az + bz) / 2; } }
    const c = mundo.cerca(x, z, 30).sort((p, q) => p.d - q.d)[0]; if (c && c.d < d) { const p = mundo.punto(c.v, c.s); a = p.x; b = p.z; } const fi = Math.atan2(a - x, b - z); return { x, z, y: mundo.altura(x, z), fi, tx: Math.cos(fi), tz: -Math.sin(fi) };
  };
  o.sitio = sitio;
  for (const [s0, s1, l] of v.medido ? [] : D.llanos) for (let i = 0; i < v.n; i++) { // explanada a ras de la calzada, hasta `l` metros a cada lado; donde se ha medido el terreno no hace falta
    const f = i * v.paso - s0, g = s1 - i * v.paso, k = Math.min(1, Math.max(0, 1 + Math.min(f, g) / 8)); if (k > 0) { v.llano[i] = Math.max(v.llano[i], l * k); v.influye[i] = Math.max(v.influye[i], (l + 3.5) * k); }
  }
  for (const [x, z] of D.quita) mundo.quitar(mundo.edificios.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)); // huellas de los datos que no son una casa
  const encara = (fi0, dx, dz) => { let k = 0, mejor = -1e9; for (let i = 0; i < 4; i++) { const f = fi0 + i * Math.PI / 2, d = Math.sin(f) * dx + Math.cos(f) * dz; if (d > mejor + 1e-6) { mejor = d; k = i; } } return k; }; // cuartos de vuelta para mirar hacia (dx, dz)
  for (const e of D.edificios) {
    let c;
    if (e.techo || e.borde) { const { caja, pies, mas } = medida(e); c = caja; for (const d of mundo.casasCerca(c.x, c.z).filter(d => !d.hecha && dentro(pies, d.x, d.z))) mundo.quitar(d); mundo.anadir(c); for (const k of mas) mundo.anadir({ ...k, alto: 6, hecha: true, bloque: e.bloque }); } // medida con el láser (casa.js): sustituye a la huella de los datos
    else if (e.en || e.huella) {
      if (e.huella) { const [x, z, a, b, ang] = e.huella; c = { x, z, a, b, ang, alto: 6 }; mundo.anadir(c); }
      else c = mundo.edificios.reduce((a, b) => Math.hypot(b.x - e.en[0], b.z - e.en[1]) < Math.hypot(a.x - e.en[0], a.z - e.en[1]) ? b : a);
      if (e.en && Math.hypot(c.x - e.en[0], c.z - e.en[1]) > 1) throw new Error('No hay edificio en ' + e.en);
      const p = mundo.cerca(c.x, c.z, 60).filter(p => p.v === v).sort((a, b) => a.d - b.d)[0], via = p && mundo.punto(v, p.s), k = encara(-c.ang, ...(e.mira || [via.x - c.x, via.z - c.z])); // lejos de la carretera hace falta `mira`
      c.fi = -c.ang + k * Math.PI / 2; c.ancho = k % 2 ? c.b : c.a; c.fondo = k % 2 ? c.a : c.b;
      if (e.ocupa) { const [w, f, dx = 0] = e.ocupa, d = (c.fondo - f) / 2; c.x += Math.sin(c.fi) * d + Math.cos(c.fi) * dx; c.z += Math.cos(c.fi) * d - Math.sin(c.fi) * dx; Object.assign(c, { ancho: w, fondo: f, a: w, b: f, ang: -c.fi }); }
    } else {
      const base = sitio(e.s, e.lat).fi, k = e.mira ? encara(base, ...e.mira) : 0, hondo = k % 2 ? e.ancho : e.fondo, p = sitio(e.s, e.lat), fuera = Math.sign(e.lat) * hondo / 2, fi = p.fi + k * Math.PI / 2; p.x -= p.tz * fuera; p.z += p.tx * fuera; // `lat` es siempre la cara que da a la calle
      c = { x: p.x, z: p.z, a: e.ancho, b: e.fondo, ang: -fi, alto: 6, fi, ancho: e.ancho, fondo: e.fondo }; mundo.anadir(c);
    }
    c.hecha = true; if (e.bloque) c.bloque = e.bloque; const casa = { ...e, ...c }; o.casas.push(casa);
    if (e.escalinata) { const [x, z, a, b] = escalones(mundo, casa).caja, k = Math.cos(c.fi), n = Math.sin(c.fi); mundo.anadir({ x: c.x + x * k + z * n, z: c.z - x * n + z * k, a, b, ang: -c.fi, alto: 1, hecha: true, objeto: true, escalera: true }); }
  }
  const caja = (x, z, a, b, ang) => mundo.anadir({ x, z, a, b, ang, alto: 1, hecha: true, objeto: true });
  for (const [puntos, alto, tipo, remate] of D.cierres.filter(c => Array.isArray(c[0]))) { // por puntos del mundo, en vez de metros de la vía
    const t = tramos(puntos), P = [...t.map(k => k[0]), t[t.length - 1][1]].map(([x, z]) => ({ x, z })); o.cierres.push({ puntos: P, alto, tipo, remate, n: t.length });
    for (const [a, b, L, fi] of t) caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, remate === 'seto' ? .9 : .35, -fi);
  }
  for (const [tipo, a, b, c, d, e] of D.piezas) if (tipo === 'tablas') for (const [p, q, L, fi] of tramos(a)) caja((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L, .14, -fi); else if (tipo === 'pilon') caja(a, b, c, d, e);
  for (const [s0, s1, lat, alto, tipo, remate] of D.cierres.filter(c => !Array.isArray(c[0]))) {
    const n = Math.max(1, Math.round((s1 - s0) / 3)); o.cierres.push({ s0, s1, lat, alto, tipo, remate, n });
    for (let i = 0; i < n; i++) { const a = mundo.anotado(v, s0 + (s1 - s0) * i / n, lat, {}), b = mundo.anotado(v, s0 + (s1 - s0) * (i + 1) / n, lat, {}); caja((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(b.x - a.x, b.z - a.z), remate === 'seto' ? .9 : .35, Math.atan2(b.z - a.z, b.x - a.x)); }
  }
  for (const [s, lat, giro, color, tipo] of D.coches) { const p = sitio(s, lat), ang = Math.atan2(p.tz, p.tx) + giro * Math.PI / 180; o.coches.push({ ...p, ang, color, tipo }); caja(p.x, p.z, 4.2, 1.75, ang); }
  for (const [s, lat] of D.contenedores) { const p = sitio(s, lat); caja(p.x, p.z, 1.6, 1.1, -p.fi); }
  for (const [tipo, s, lat, tam] of D.arboles) { const p = sitio(s, lat); o.arboles.push({ tipo, x: p.x, y: p.y, z: p.z, tam, giro: r() * 6.28, t: r() }); }
  for (const [s, lat] of D.macetas) { const p = sitio(s, lat); o.arboles.push({ tipo: 'zarza', x: p.x, y: p.y + .5, z: p.z, tam: .36 + r() * .1, giro: r() * 6.28, t: r() }); }
  const R = D.ribera; for (let i = 0; R && i < R.cuantos * 5; i++) { // en las orillas, fuera del agua y sin amontonarse
    const s = R.s[0] + r() * (R.s[1] - R.s[0]), l = (r() < .5 ? -1 : 1) * (R.lat[0] + r() * (R.lat[1] - R.lat[0])), p = sitio(s, l), t = r();
    if (p.y < mundo.nivelEn(p.x, p.z) + .35 || o.arboles.filter(a => a.tipo === 'chopo').length >= R.cuantos || o.arboles.some(a => Math.hypot(a.x - p.x, a.z - p.z) < 2.8)) continue;
    if (mundo.casasCerca(p.x, p.z).some(e => Math.hypot(e.x - p.x, e.z - p.z) < Math.max(e.a, e.b) / 2 + 2) || mundo.cerca(p.x, p.z, 12).some(c => c.d < 8)) continue;
    o.arboles.push({ tipo: 'chopo', x: p.x, y: p.y, z: p.z, tam: .7 + t * .45, giro: r() * 6.28, t });
  }
  for (const { ancho, puntos, por, suelo, tinte, raso, boca, cola } of D.calles) {
    const l = puntos || por.map(([s, lat]) => { const p = sitio(s, lat); return [p.x, p.z]; });
    o.sendas.push({ ancho: Math.max(...[ancho].flat()), anchos: l.map((_, i) => Array.isArray(ancho) ? ancho[i] ?? ancho.at(-1) : ancho), suelo, tinte, raso, boca, cola, puntos: l });
  } // en coordenadas del mundo o, con `por`, en metros de la vía; `ancho`, el mismo en toda la calle o uno por punto (si faltan, sigue el último)
  o.abre = D.firmes.map(f => { // las entradas sueltas se abren hacia la carretera, menos por el lado en que sigue otro firme
    const [s0, s1, l0, l1, mat] = f; if (Array.isArray(l0) || Array.isArray(l1) || ['cruce', 'acera', 'hormigon'].includes(mat) || s1 - s0 > 32) return null;
    const hondo = Math.abs(l1 - l0), a = Math.min(Math.abs(l0), Math.abs(l1)); if (a > 3.7 || hondo < 1.5) return null; const R = Math.min(hondo * .75, 2.2), lado = Math.sign(l0 + l1);
    return [s0, s1].map(s => D.firmes.some(g => g !== f && Math.sign([g[2], g[3]].flat().reduce((p, q) => p + q)) === lado && g[0] <= s + .6 && g[1] >= s - .6) ? 0 : R);
  });
  for (const k of o.sendas) trazar(mundo, o, k);
  const palos = o.palos = []; for (const a of o.arboles) if (!BLANDO.includes(a.tipo)) palos.push([a.x, a.z, a.tipo === 'platano' ? .24 : .2]);
  for (const l of [D.farolas, D.postes, D.senales, D.pilares]) for (const [s, lat] of l) if (s !== undefined) { const q = sitio(s, lat); palos.push([q.x, q.z, l === D.pilares ? .35 : .1]); }
}
// Escalera de una casa, en su sistema local (x a lo largo de la fachada, z hacia fuera): `escalinata` = [x, 1 si sube a la primera planta, lado].
// Sin lado sale de frente; con lado (1 derecha, -1 izquierda) baja pegada a la fachada desde ese extremo del corredor o del rellano.
export function escalones(m, e) {
  const [x, sube, lado] = e.escalinata, W = e.ancho, F = e.fondo / 2, k = Math.cos(e.fi), s = Math.sin(e.fi), pie = (x, z) => m.altura(e.x + x * k + z * s, e.z - x * s + z * k);
  const y0 = Math.max(pie(0, F + .5), Math.min(pie(-W / 2, F), pie(W / 2, F), pie(-W / 2, -F), pie(W / 2, -F))) + (e.zocalo || 0), y1 = sube ? 3.2 : 0;
  const lx = sube ? W / 2 : lado * x + W * .3, nivel = (lado ? pie(lado * (lx + (sube ? 4.5 : 2)), F + .6) : pie(x, F + (sube ? 2.15 : 1))) - y0, n = Math.max(2, Math.ceil((y1 - nivel) / .19)), ini = lado ? lx : F + (sube ? 1.15 : 1.6), fin = ini + n * .3;
  return { n, y1, h: (y1 - nivel) / n, ini, caja: lado ? (sube ? [lado * (ini + fin) / 2, F + .6, fin - ini, 1.2] : [(x - lado * W * .3 + lado * fin) / 2, F + .6, fin - ini + W * .6, 1.2]) : [x, (F + fin) / 2, 1.2, fin - F] };
}
const BLANDO = ['zarza', 'parra']; // plantas sin tronco con el que chocar

// Lo que se abre una boca a `b` metros del asfalto: una esquina en curva de radio R
export const esquina = (R, b) => b >= R ? 0 : R - Math.sqrt(R * R - (R - Math.max(0, b)) ** 2);
const alAsfalto = (m, x, z) => { let b = 99; for (const p of m.cerca(x, z, 14)) b = Math.min(b, p.d - p.m); return b; }; // metros hasta el asfalto más cercano, negativos dentro
// La planta de una calle de al lado, en filas de [izquierda, derecha]. Si llega cerca de la carretera se alarga hasta meterse debajo de ella y se abre en curva (`boca`: el radio; 0, sin boca),
// y si es de asfalto o tierra y acaba en medio del campo, se estrecha hasta perderse (`cola: 0`, corte recto; `cola: 1`, también de cemento)
function trazar(m, o, k) {
  const P = k.puntos, W = k.anchos, eje = [], n = P.length, Q = (i) => i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i];
  for (let i = 0; i < n - 1; i++) { // curva centrípeta, que no se sale en las esquinas
    const [a, b, c, d] = [Q(i - 1), Q(i), Q(i + 1), Q(i + 2)], t1 = Math.sqrt(largo(a, b)), t2 = t1 + Math.sqrt(largo(b, c)), t3 = t2 + Math.sqrt(largo(c, d)), N = Math.max(1, Math.round(largo(b, c)));
    for (let j = 0; j < N; j++) { const t = t1 + (t2 - t1) * j / N, L = (p, q, u, v) => [0, 1].map(e => p[e] + (q[e] - p[e]) * (t - u) / (v - u)), A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); eje.push([...L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2), W[i] + (W[i + 1] - W[i]) * j / N]); }
  }
  eje.push([...P[n - 1], W[n - 1]]); const radios = [W[0], W[n - 1]].map(a => k.boca ?? (a > 9 ? 0 : Math.min(4, Math.max(2, a * .8)))), pisado = (x, z) => o.D.firmes.length && enFirme(m, o, x, z), fin = [0, 0];
  for (const e of [0, 1]) { // los dos extremos, el último dando la vuelta a la lista
    if (e) eje.reverse(); const R = radios[e], [p, q] = eje, ancho = p[2], L = largo(p, q), d = [(p[0] - q[0]) / L, (p[1] - q[1]) / L], b0 = alAsfalto(m, p[0], p[1]), nuevo = []; let llega = b0 < -.3;
    if (R) for (let s = .5; s < 14 && b0 < 10 && !llega; s += .5) { const x = p[0] + d[0] * s, z = p[1] + d[1] * s; if (b0 > 1 && pisado(x, z)) break; nuevo.push([x, z, ancho]); const lados = [-1, 1].map(l => alAsfalto(m, x - d[1] * l * ancho / 2, z + d[0] * l * ancho / 2)); llega = Math.max(...lados) < -.4 || alAsfalto(m, x, z) < -2.4; }
    if (llega) { eje.unshift(...nuevo.reverse()); fin[e] = 1; }
    else if ((k.cola ?? k.suelo !== 'cemento') && ancho < 7 && b0 > 9 && !pisado(p[0], p[1]) && !o.sendas.some(j => j !== k && enSenda(j, p[0], p[1])) && !m.casasCerca(p[0], p[1]).some(c => Math.hypot(c.x - p[0] - d[0] * 4, c.z - p[1] - d[1] * 4) < Math.min(c.a, c.b) / 2 + 2.5)) { const l = ancho * 2.2; for (let s = .5; s <= l; s += .5) eje.unshift([p[0] + d[0] * s, p[1] + d[1] * s, ancho]); fin[e] = -l; }
  }
  eje.reverse(); const M = eje.length; k.filas = []; k.abre = [];
  eje.forEach((p, i) => {
    const a = eje[Math.max(0, i - 1)], b = eje[Math.min(M - 1, i + 1)], L = largo(a, b), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, j = Math.min(i, M - 1 - i), e = i < M / 2 ? 0 : 1, R = radios[e]; let w = p[2] / 2;
    if (fin[e] < 0 && j < -fin[e] * 2) { const t = j / (-fin[e] * 2); w *= Math.sqrt(t) * (.86 + .14 * Math.sin(i * 1.7)) + .02; }
    k.filas.push([-1, 1].map(l => { const r = w + (R && fin[e] === 1 && j < 60 ? esquina(R, alAsfalto(m, p[0] + nx * w * l, p[1] + nz * w * l)) : 0); return [p[0] + nx * r * l, p[1] + nz * r * l]; }));
  });
  const X = k.filas.flat().map(p => p[0]), Z = k.filas.flat().map(p => p[1]); k.caja = [Math.min(...X) - .1, Math.max(...X) + .1, Math.min(...Z) - .1, Math.max(...Z) + .1];
}
const largo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const enPueblo = (mundo, v, s) => mundo.calles.some(c => c.v === v && !c.D.campo && s >= c.D.tramo[0] && s <= c.D.tramo[1]);
const enSenda = ({ ancho, puntos, filas, caja: c }, x, z) => filas ? x > c[0] && x < c[1] && z > c[2] && z < c[3] && filas.some(([a, b], i) => { if (!i) return false; const [d, c] = filas[i - 1], q = [a, b, c, d]; let s = 0; for (let j = 0; j < 4; j++) { const u = q[j], w = q[(j + 1) % 4], k = Math.sign((w[0] - u[0]) * (z - u[1]) - (w[1] - u[1]) * (x - u[0])); if (k && s && k !== s) return false; s = k || s; } return true; }) : puntos.some(([ax, az], i) => { if (!i) return false; const [bx, bz] = puntos[i - 1], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); return Math.hypot(x - ax - ex * t, z - az - ez * t) < ancho / 2; });
// Dentro de un suelo anotado por metros de la vía, con la boca que se le haya abierto
function enFirme(mundo, c, x, z) {
  for (const p of mundo.cerca(x, z, 40)) if (p.v === c.v && p.s >= c.D.tramo[0] && p.s <= c.D.tramo[1]) for (const [i, [a, b, l0, l1]] of c.D.firmes.entries()) {
    const [e0, e1] = c.abre[i] || [0, 0]; if (p.s < a - e0 || p.s > b + e1) continue; const t = Math.min(1, Math.max(0, (p.s - a) / (b - a))), u = mundo.lateral(p.v, p.s, ladoEn(l0, t)), w = mundo.lateral(p.v, p.s, ladoEn(l1, t));
    if (p.lat > u && p.lat < w) { const h = Math.abs(u) < Math.abs(w) ? p.lat - u : w - p.lat; if (p.s > a - esquina(e0, h) && p.s < b + esquina(e1, h)) return true; }
  }
  return false;
}
// El lado de un firme: metros fijos o [al principio, al final]
export const ladoEn = (l, t) => Array.isArray(l) ? l[0] + (l[1] - l[0]) * t : l;
// Donde la foto enseña que no hay nada, no se siembra
export const enClaro = (mundo, x, z) => mundo.cerca(x, z, 50).some(p => mundo.calles.some(c => c.v === p.v && c.D.claros.some(([a, b, l0, l1]) => p.s > a && p.s < b && p.lat > l0 && p.lat < l1)));
// 0 fuera del pueblo, 1 dentro (sin matorral ni robles sueltos), 2 suelo pavimentado
export function enCalle(mundo, x, z) {
  if (!mundo.calles.length) return 0; let r = 0; if (mundo.enAtajo(x, z)) return 2;
  for (const c of mundo.calles) for (const k of c.sendas) if (enSenda(k, x, z)) return 2;
  for (const p of mundo.cerca(x, z, 40)) for (const c of mundo.calles) {
    if (p.v !== c.v || p.s < c.D.tramo[0] || p.s > c.D.tramo[1]) continue; if (p.d < c.D.despeje) r = Math.max(r, 1);
    if (c.D.firmes.length && enFirme(mundo, c, x, z)) return 2;
  }
  return r;
}

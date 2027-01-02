// Calle modelada a mano a partir de los datos de cada pueblo (elpuente.js, barrio.js, riego.js, sanmiguel.js…): fachadas, tejados, solados, cierres, árboles, coches y mobiliario.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { azar, tablero } from './mundo.js';
import { enCalle, escalones, esquina, ladoEn, metido } from './asentar.js';
import { perforable } from './maqueta.js';
import { copa, tronco, NORMAL, traslucida, materialTronco, corteza, CELDA_HOJA } from './vegetacion.js';
import { crecer, fundir, detalle } from './ramas.js';
import { casa, medida, PIEZAS } from './casa.js';
import { cartel } from './via.js';
import { Rodal } from './recorte.js';
import { aligerar, barajar, movil, soloGuia } from './ligero.js';
import { deFirme, foto } from './firmes.js';
import { deMuro, deFoto, LADO } from './muros.js';
import { Piedras, nucleo, aNivel } from './piedras.js';
import { posar } from './suelo.js';
import { lienzo, textura, ladrillo, losas, aplacado, lama } from './texturas.js';

const C = new THREE.Color(), rgb = (h) => C.set(h).toArray();
const ZONA = 300, ZONA_MENUDA = 100, HASTA = { menuda: movil ? 160 : 500, vidrio: 900, luz: 700, lama: 900, lisa: 1200, asfalto: 900, acera: 900, pista: 900, cemento: 900, tierra: 900 }; // menuda: barrotes, molduras y demás piezas pequeñas de «lisa». Metros: lado de las zonas, y hasta dónde se dibuja lo que de lejos no se distingue
// Acumula cajas y polígonos por material y zona, para dibujar todas las calles con unas pocas mallas
class Obra {
  constructor() { this.m = {}; this.origen(0, 0, 0, 0); }
  origen(x, y, z, fi) { this.o = [x, y, z, Math.cos(fi), Math.sin(fi)]; return this; } // z local mira a la calzada, x a lo largo
  punto([x, y, z]) { const [a, b, c, k, s] = this.o; return [a + x * k + z * s, b + y, c - x * s + z * k]; }
  poli(mat, pts, color = 0xffffff, uv) { // polígono convexo, antihorario visto desde fuera
    const w = pts.map(p => this.punto(p)), a = w[0]; let col = Array.isArray(color) ? color : rgb(color);
    let n = [0, 0, 0]; for (let i = 0; i < w.length; i++) { const p = w[i], q = w[(i + 1) % w.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); }
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l); if (mat === 'lisa' && l < .24) mat = 'menuda'; // l: el doble de su área
    const Z = mat === 'menuda' ? ZONA_MENUDA : ZONA, zonas = this.m[mat] ||= new Map(), z = Math.floor(a[0] / Z) * 1000 + Math.floor(a[2] / Z); let B = zonas.get(z); if (!B) zonas.set(z, B = { p: [], n: [], u: [], c: [], i: [] });
    if (n[1] < -.7 && mat !== 'teja') col = [col[0] * .72, col[1] * .92, col[2] * 2.3]; // a los techos les llega el rebote dorado del campo: se compensa
    const h = Math.hypot(n[0], n[2]), U = h > .1 ? [n[2] / h, 0, -n[0] / h] : [1, 0, 0], V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const b = B.p.length / 3; for (let i = 2; i < w.length; i++) B.i.push(b, b + i - 1, b + i);
    for (let k = 0; k < w.length; k++) { B.p.push(...w[k]); B.n.push(...n); const d = w[k].map((x, j) => x - a[j]); B.u.push(...(uv ? uv[k] : [dot(d, U), dot(d, V)])); B.c.push(...col); }
  }
  caja(mat, x, y, z, w, h, d, color, base = false) { // centro en x, z; apoyada en y
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, col = Array.isArray(color) ? color : rgb(color ?? 0xffffff);
    this.poli(mat, [[a, y, e], [b, y, e], [b, t, e], [a, t, e]], col); this.poli(mat, [[b, y, c], [a, y, c], [a, t, c], [b, t, c]], col);
    this.poli(mat, [[b, y, e], [b, y, c], [b, t, c], [b, t, e]], col); this.poli(mat, [[a, y, c], [a, y, e], [a, t, e], [a, t, c]], col);
    this.poli(mat, [[a, t, e], [b, t, e], [b, t, c], [a, t, c]], col); if (base) this.poli(mat, [[a, y, c], [b, y, c], [b, y, e], [a, y, e]], col);
  }
  torno(mat, x, y, z, perfil, color, lados = 10) { // cuerpo de revolución: perfil de [radio, altura], de abajo arriba
    for (let i = 0; i < perfil.length - 1; i++) for (let k = 0; k < lados; k++) { const [r0, h0] = perfil[i], [r1, h1] = perfil[i + 1], f = k / lados * 6.2832, g = (k + 1) / lados * 6.2832, P = (r, h, q) => [x + Math.sin(q) * r, y + h, z + Math.cos(q) * r];
      const q = [P(r0, h0, f), P(r0, h0, g), P(r1, h1, g), P(r1, h1, f)]; this.poli(mat, r0 < .001 ? [q[0], q[2], q[3]] : r1 < .001 ? q.slice(0, 3) : q, color); }
  }
  lotes() { return Object.entries(this.m).flatMap(([k, zonas]) => [...zonas.values()].map(({ i, ...B }) => ({ k, ...Object.fromEntries(Object.entries(B).map(([n, l]) => [n, new Float32Array(l)])), i: new Uint32Array(i) }))); }
}
// La misma obra sin levantar nada: solo dice dónde cae cada cosa, para colgar carteles y plantar setos cuando las calles vienen ya hechas (hechas.js)
class Replanteo extends Obra { get hecha() { return true; } poli() {} caja() {} torno() {} }
function mallas(lotes, mats, grupo) {
  for (const { k, ...B } of lotes) {
    const g = new THREE.BufferGeometry(); for (const [n, l, w] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.u, 2], ['color', B.c, 3]]) g.setAttribute(n, new THREE.BufferAttribute(l, w)); g.setIndex(new THREE.BufferAttribute(B.i, 1));
    const m = new THREE.Mesh(g, mats[k]); m.castShadow = !(movil && k === 'menuda') && !['asfalto', 'acera', 'pista', 'cemento', 'tierra'].includes(k); m.receiveShadow = true; if (HASTA[k] || movil) m.userData.hasta = HASTA[k] || 1600; grupo.add(m);
  }
}

const BAJO = 3.2, PLANTA = 2.85, GERANIO = [0xd4245a, 0xe0457a, 0xc21f3a, 0x3f6a2a, 0x4d7a33];
const MUROS = { piedra: 'piedra', laja: 'laja', ladrillo: 'ladrillo', sillar: 'sillar', aplacado: 'aplacado' }, BAJOS = { piedra: ['piedra', 0xffffff], laja: ['laja', 0xffffff], gris: ['revoco', 0xb4b4b0], hormigon: ['revoco', 0x9c968a], ladrillo: ['ladrillo', 0xc97c55] };
function edificio(o, m, e, r) {
  if (e.iglesia) return iglesia(o, m, e); if (e.techo || e.borde) return o.hecha ? null : casa(o, m, e);
  const W = e.ancho, D = e.fondo, n = e.plantas.length, k = Math.cos(e.fi), s = Math.sin(e.fi), pie = (x, z) => m.altura(e.x + x * k + z * s, e.z - x * s + z * k), r2 = azar(e.x * 13 + e.z * 7 | 0);
  const esq = [pie(-W / 2, D / 2), pie(W / 2, D / 2), pie(-W / 2, -D / 2), pie(W / 2, -D / 2)], y0 = Math.max(pie(0, D / 2 + .5), Math.min(...esq)) + (e.zocalo || 0), hondo = Math.min(...esq) - y0 - .8;
  const alto = n < 2 && e.altura ? e.altura + .25 : BAJO + (n - 1) * PLANTA + .25, muro = MUROS[e.muro] || 'revoco', rustico = muro === 'piedra' || muro === 'laja', color = e.color ?? 0xffffff, bajo = BAJOS[e.bajo] || [muro, color];
  const zocalada = () => { for (const [y, h] of [[hondo, .95 - hondo], [1.7, .22]]) o.caja('lisa', 0, y, 0, W + .06, h, D + .06, e.faja); }; // zócalo y faja de otro color
  const marco = e.marco ?? (rustico ? 0x5a3b26 : 0xf2f0ea), F = D / 2, techoBajo = n > 1 ? BAJO : alto, porche = e.porche ?? (e.plantas[0].startsWith('oo') ? 3.2 : 0), PERSIANAS = e.persiana !== undefined ? [e.persiana] : [0xd9d3c4, 0xe6e3da, 0xb9b3a6];
  const gira = (c) => o.origen(e.x, y0, e.z, e.fi + c * Math.PI / 2); // cara 0, la de la calle; 1, la derecha vista desde ella; 2, la trasera; 3, la izquierda
  // huecos: x a lo largo, y del alféizar, sobre la cara en la que se esté trabajando, a `f` metros del centro
  const ventana = (x, y, f, w = 1.1, h = 1.35, c = marco) => {
    const recerco = e.recerco ?? e.faja ?? (rustico ? 0xbdb5a5 : null); if (recerco) o.caja('lisa', x, y - .16, f, w + .5, h + .36, .04, recerco);
    if (e.cadenas) for (const l of [-1, 1]) for (let i = 0; i * .27 < h + .3; i++) { const a = i % 2 ? .2 : .34; o.caja('lisa', x + l * (w / 2 + .07 + a / 2), y - .14 + i * .27, f, a, .245, .07, e.cadenas); } // sillares fingidos alrededor del hueco
    for (const [px, py, a, b] of [[0, h, w + .14, .07], [0, -.07, w + .14, .07], [-w / 2 - .035, 0, .07, h], [w / 2 + .035, 0, .07, h], [0, 0, .07, h]]) o.caja('lisa', x + px, y + py, f, a, b, .16, c);
    const p = r(), q = r2(), tinte = q < .3 ? [3.1, 2.9, 2.6] : q < .45 ? [1.9, 1.8, 1.7] : [1, 1, 1], z = f + .05; o.poli('vidrio', [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], tinte); // algunas, con visillo
    if (p < .45) lamas(x, y + h * (.35 + p), f + .062, w, h * (.65 - p), PERSIANAS[r2() * PERSIANAS.length | 0]); o.caja('lisa', x, y - .16, f + .08, w + .3, .08, .28, 0xb9b2a4);
  };
  const lamas = (x, y, z, w, h, c, depie) => { const a = x - w / 2, b = x + w / 2, q = [[a, y], [b, y], [b, y + h], [a, y + h]]; o.poli('lama', q.map(([u, v]) => [u, v, z]), c, q.map(([u, v]) => depie ? [v, u * .55] : [u, v * (e.porton !== undefined && h > 2 ? .55 : 1)])); };
  const baranda = (x, y, f, w, d, c = e.hierro ?? 0x2c2f31) => {
    if (e.celosia) { for (const yy of [0, .93]) o.caja('lisa', x, y + yy, f + d, w, .07, .1, 0xd8dcdc); for (let j = 0; j < 4; j++) for (let i = 0; i < w / .36; i++) o.caja('lisa', x - w / 2 + .18 + i * .36 + (j % 2 ? .09 : -.06), y + .09 + j * .21, f + d + (j % 2 ? .02 : 0), .27, .19, .05, e.celosia); return; }
    for (const yy of [.12, .98]) { o.caja('lisa', x, y + yy, f + d, w, .05, .05, c); if (d > .1) for (const l of [-1, 1]) o.caja('lisa', x + l * w / 2, y + yy, f + d / 2, .05, .05, d, c); } for (let i = 0; i <= w / .17; i++) o.caja('lisa', x - w / 2 + i * .17, y + .12, f + d, .028, .88, .028, c); if (d > .3) for (const l of [-1, 1]) for (let q = .17; q < d; q += .17) o.caja('lisa', x + l * w / 2, y + .12, f + q, .028, .88, .028, c); };
  const flores = (x, y, z, w) => { for (let i = 0; i < w * 44; i++) { const t = .06 + r() * .1; o.caja('lisa', x + (r() - .5) * w, y + .62 + r() * .42, z + (r() - .35) * .3, t, t, t, GERANIO[r() * 5 | 0]); } };
  const balcon = (x, y, f, w, d = .95) => { o.caja('lisa', x, y - .16, f + d / 2, w, .16, d, 0xc9c1b1, true); baranda(x, y, f, w - .06, d - .05); if (e.flores) flores(x, y, f + d, w); };
  const portal = (x, f, w, h, c, y = 0) => { o.caja('lisa', x, y, f, w + .2, h + .1, .1, 0x8f887b); o.caja('lisa', x, y, f + .02, w, h, .12, c); };
  const balaustrada = (y, f, w) => { o.caja('lisa', 0, y + .85, f, w, .12, .2, e.balaustre); o.caja('lisa', 0, y, f, w, .1, .2, e.balaustre); for (let x = -w / 2 + .1; x < w / 2; x += .27) o.caja('lisa', x, y + .1, f, .11, .76, .11, e.balaustre); };
  // Una pared entera: el paño, con las terrazas vaciadas, y lo que lleva cada planta de abajo arriba
  const semilla = Math.abs(Math.round(e.x * 3 + e.z * 7)) % 16 * 64; // cada casa, con otro reparto de piedras (deFoto)
  const cara = (c, filas, liso) => {
    const A = c % 2 ? D : W, f0 = c % 2 ? W / 2 : F, [mat, tono] = c === 0 && e.frente ? [MUROS[e.frente] || 'revoco', 0xffffff] : [muro, color]; gira(c);
    const plano = (mt, col, x0, x1, y1, y2, z) => o.poli(mt, [[x0, y1, z], [x1, y1, z], [x1, y2, z], [x0, y2, z]], col, [[x0, y1], [x1, y1], [x1, y2], [x0, y2]].map(([u, v]) => [u + c * 7.3 + semilla * (LADO[mt] || 0), v]));
    const [bm, bc] = c === 0 && e.frente && !e.bajo ? [mat, tono] : bajo; plano(bm, bc, -A / 2 + (c === 1 ? porche : 0), A / 2 - (c === 3 ? porche : 0), hondo, techoBajo, c ? f0 : f0 - porche);
    for (let i = 1; i < n; i++) { const ya = BAJO + (i - 1) * PLANTA, yb = i === n - 1 ? alto : ya + PLANTA, fila = filas?.[i] || '', paso = A / (fila.length || 1);
      if (!fila.includes('T')) { plano(mat, tono, -A / 2, A / 2, ya, yb, f0); continue; }
      [...fila].forEach((t, j) => { const a = j * paso - A / 2, b = a + paso; if (t !== 'T') return plano(mat, tono, a, b, ya, yb, f0);
        const u = a + .12, v = b - .12, h = ya + PLANTA - .42, d = 1.7, z = f0 - d, w = v - u, x = (u + v) / 2, som = 0xb8b4ab; plano(mat, tono, a, u, ya, yb, f0); plano(mat, tono, v, b, ya, yb, f0); plano(mat, tono, u, v, h, yb, f0);
        plano('revoco', color, u, v, ya, h, z); o.poli('revoco', [[u, ya, f0], [u, ya, z], [u, h, z], [u, h, f0]], som); o.poli('revoco', [[v, ya, z], [v, ya, f0], [v, h, f0], [v, h, z]], som); o.poli('lisa', [[u, ya + .01, f0], [v, ya + .01, f0], [v, ya + .01, z], [u, ya + .01, z]], 0x9a8f80); o.poli('lisa', [[u, h, z], [v, h, z], [v, h, f0], [u, h, f0]], 0xb9b8ba);
        ventana(x - w * .2, ya + .1, z, Math.min(1.3, w * .42), 2.05); if (w > 2.6) ventana(x + w * .26, ya + .95, z, 1, 1.15); const vuela = e.terraza ?? .35; o.caja('lisa', x, ya - .16, f0 + vuela / 2, w + .2, .18, vuela, 0xc9c1b1, true); baranda(x, ya, f0, w + .1, vuela - .04); if (e.flores) flores(x, ya, f0 + vuela, w); }); }
    if (liso || !filas) return;
    filas.forEach((fila, i) => {
      const y = i ? BAJO + (i - 1) * PLANTA : 0, f = i || c ? f0 : f0 - porche, paso = A / fila.length;
      if (i && e.balaustre && !c) balaustrada(y, F + .1, W - .1);
      [...fila].forEach((t, j) => {
        const x = (j + .5) * paso - A / 2, w = Math.min(paso - .5, 3);
        if (t === 'h') o.caja('lisa', x, y + (i ? .1 : 0), f, Math.min(paso - .7, 3), i ? 2.2 : 2.5, .06, 0x2b2622); // hueco sin carpintería, de obra parada
        if (t === 'v') ventana(x, y + .95, f, e.grande && i ? 1.5 : Math.min(1.15, paso - .5), e.grande && i ? 1.6 : 1.3);
        if (t === 'w') { o.caja('revoco', x, y - .5, f + .1, paso - .5, PLANTA, .2, 0xe2e0dc, true); for (const l of [-1, 1]) ventana(x + l * paso * .2, y + .7, f + .2, Math.min(1.1, paso * .3), 1.65); } // cuerpo saliente con dos ventanas altas
        if (t === 'b') { ventana(x, y + .12, f, Math.min(1.3, paso - .6), 2.1); balcon(x, y, f, Math.min(paso - .3, e.balcon ?? 2.8), e.balcon ? .8 : .95); }
        if (t === 'B') { for (const l of paso > 7 ? [-.32, 0, .32] : [-.24, .24]) ventana(x + l * paso, y + .12, f, Math.min(1.25, paso * .3), 2.1); balcon(x, y, f, paso - .25, 1.05); }
        if (t === 'A') { for (const l of [-.24, .24]) ventana(x + l * paso, y + .95, f, 1.15, 1.3); const a = paso - .5, d = .9; o.caja('lisa', x, y - .16, f + d / 2, a, .16, d, 0xe6e4de, true); o.caja('revoco', x, y, f + d - .05, a, .95, .1, 0xe6e4de); for (const l of [-1, 1]) o.caja('revoco', x + l * (a / 2 - .05), y, f + d / 2, .1, .95, d, 0xe6e4de); } // balcón de antepecho macizo
        if (t === 'C') { const c = e.madera ?? 0x5b3b28, a = paso + .02, d = 1.15; o.caja('lisa', x, y - .16, f + d / 2, a, .16, d, c, true); ventana(x - paso * .2, y + .95, f, .8, 1, c); portal(x + paso * .22, f, .9, 2, c, y); // corredor corrido, con pies derechos hasta el alero
          for (const yy of [.12, .95]) o.caja('lisa', x, y + yy, f + d - .06, a, .07, .07, c); for (let i = 0; i < a / .19; i++) o.caja('lisa', x - a / 2 + .09 + i * .19, y + .12, f + d - .06, .05, .85, .035, c); for (const l of [-1, 1]) o.caja('lisa', x + l * (a / 2 - .07), y, f + d - .07, .13, PLANTA - .2, .13, c); o.caja('lisa', x, y + PLANTA - .38, f + d - .07, a, .16, .14, c);
          if (e.flores) for (let i = 0; i < a * 9; i++) { const q = .1 + r() * .16; o.caja('lisa', x + (r() - .5) * a, y + .8 + r() * .35, f + d + r() * .15, q, q, q, GERANIO[r() * 5 | 0]); } }
        if (t === 'a') { const c = e.tablas ?? 0x4a78a3; o.caja('lisa', x, y - .16, f + .55, w + .4, .16, 1.1, 0x5b3b28, true); o.caja('lisa', x, y, f + .55, w + .4, 1.15, 1.1, c); for (const l of [-1, 1]) o.caja('lisa', x + l * (w / 2 + .14), y + 1.1, f + 1.02, .12, PLANTA - 1.3, .12, c); }
        if (t === 'g') { const crema = e.galeria ?? (e.junta ? color : 0xe3d3b2), c = e.junta ?? e.galeria ?? 0x4a3226, a = w + .9; o.caja('lisa', x, y - .1, f + .45, a, .22, .95, crema, true); o.caja('vidrio', x, y + .12, f + .43, w + .8, 2.1, .84, 0xffffff); o.caja('lisa', x, y + 2.2, f + .45, a, .3, .95, crema);
          for (let q = 0; q <= 4; q++) o.caja('lisa', x + (q / 4 - .5) * (w + .82), y + .12, f + .84, .09, 2.1, .08, c); for (const yy of [.12, .85, 2.12]) o.caja('lisa', x, y + yy, f + .85, w + .85, .08, .06, c); for (const l of [-1, 1]) for (const yy of [.12, .85, 2.12]) o.caja('lisa', x + l * (w + .82) / 2, y + yy, f + .43, .06, .08, .86, c); }
        if (t === 'G') { const a = Math.min(paso - .7, e.portonAncho ?? 3.4), azarosa = [0xf0efe9, 0x6d4a33, 0x7c8084, 0x8f8f8a][r() * 4 | 0], c = e.porton ?? azarosa, h = e.portonAlto ?? 2.5; portal(x, f, a, h, c); lamas(x, .04, f + .085, a, h - .04, c, e.chapa); if (e.chapa) for (const l of [-1, 0, 1]) o.caja('lisa', x + l * (a / 2 - .04), 0, f + .06, .08, h, .1, e.chapa === true ? 0x6f6a64 : e.chapa); if (e.chapa && h > 3) o.caja('lisa', x, h * .72, f + .06, a, .08, .1, e.chapa); }
        if (t === 'p' || t === 'o') { const c = marco === 0xf2f0ea ? 0x6a4a34 : marco; portal(x, f, 1.05, 2.2, c); o.caja('vidrio', x, 1.2, f + .03, .6, .75, .12, 0xffffff); for (const l of [-.24, .24]) o.caja('lisa', x + l, .2, f + .07, .34, .8, .05, c); o.caja('lisa', x + .42, 1.02, f + .1, .04, .14, .06, 0xb9b4a4); o.caja('lisa', x, 0, f + .25, 1.35, .1, .5, 0xa9a397); }
        if (t === 'e') { const a = paso - .6, c = e.junta ?? 0x5a3b26; o.caja('lisa', x, .1, f, a + .16, 2.55, .1, c); o.caja('vidrio', x, .55, f + .02, a, 2, .12, 0xffffff); for (let q = 1; q < Math.max(2, Math.round(a / 1.2)); q++) o.caja('lisa', x - a / 2 + q * a / Math.max(2, Math.round(a / 1.2)), .55, f + .03, .07, 2, .12, c); o.caja('lisa', x, 2.05, f + .03, a, .06, .12, c); }
      });
    });
  };
  const LADOS = { 1: e.dcha, 3: e.izq, 2: e.detras };
  cara(0, e.plantas);
  for (const c of [1, 2, 3]) cara(c, Array.isArray(LADOS[c]) ? LADOS[c] : null);
  gira(0);
  if (n > 1 && !e.medianera && !e.forjados && e.imposta !== false) o.caja('lisa', 0, techoBajo - .1, .03, W + .1, .16, D + .1, 0xb9b2a4);
  if (e.pie) for (const [w, d, z] of [[W + .05, .06, F - porche], [W + .05, .06, -F]]) { o.caja('lisa', 0, hondo, z, w, .55 - hondo, d, e.pie); for (const l of [-1, 1]) o.caja('lisa', l * W / 2, hondo, -porche / 2, .06, .55 - hondo, D - porche, e.pie); }
  if (porche) { const N = e.pilares ?? 5; o.poli('lisa', [[-W / 2, BAJO, F - porche], [W / 2, BAJO, F - porche], [W / 2, BAJO, F], [-W / 2, BAJO, F]], 0xa39a92); for (let i = 0; i < N; i++) o.caja('revoco', (i / (N - 1) - .5) * (W - .5), hondo, F - .25, .4, BAJO - hondo, .4, 0x99968e); }
  if (porche && e.balaustre) balaustrada(0, F - .25, W - .4);
  if (e.faja) zocalada();
  if (e.forjados) for (let i = 1; i <= n; i++) o.caja('lisa', 0, Math.min(alto, BAJO + (i - 1) * PLANTA) - .16, 0, W + .16, .3, D + .16, 0xa9a59c, true);
  if (!e.medianera && !e.forjados) for (const l of [-1, 1]) for (let i = 0; i < n; i++) for (const z of D > 8 || e.lados ? [-.25, .22] : [0]) if ((r() < .7 || e.lados) && !LADOS[l > 0 ? 1 : 3]) { // costados sin anotar
    const y = i ? BAJO + (i - 1) * PLANTA : 0; gira(l > 0 ? 1 : 3); ventana(-l * z * D, y + .97, W / 2, .95, 1.2); gira(0); }
  if (!LADOS[2]) for (let i = 1; i < n; i++) for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3.2) { const y = BAJO + (i - 1) * PLANTA + .95; o.caja('lisa', x, y, -F, 1.1, 1.35, .1, marco); o.caja('vidrio', x, y + .07, -F, .95, 1.2, .14, 0xffffff); }
  if (e.toldo) { const y = 2.85, z = F, w = W - .3, a = e.vuelo ?? 1.7; o.poli('lisa', [[-w / 2, y - .5, z + a], [w / 2, y - .5, z + a], [w / 2, y, z], [-w / 2, y, z]], e.toldo); o.poli('lisa', [[-w / 2, y - .02, z], [w / 2, y - .02, z], [w / 2, y - .52, z + a], [-w / 2, y - .52, z + a]], e.toldo); o.poli('lisa', [[-w / 2, y - .8, z + a], [w / 2, y - .8, z + a], [w / 2, y - .5, z + a], [-w / 2, y - .5, z + a]], e.toldo);
    for (const l of [-1, 1]) { const q = [[l * w / 2, y - .8, z + a], [l * w / 2, y - .8, z + .1], [l * w / 2, y, z], [l * w / 2, y - .5, z + a]]; o.poli('lisa', l > 0 ? q : q.reverse(), e.toldo); if (a > 2) o.caja('lisa', l * (w / 2 - .06), 0, z + a - .08, .07, y - .5, .07, 0x4a4c4e); } }
  if (e.escalera) for (let i = 0; i < 9; i++) o.caja('lisa', -W / 2 - .7, hondo, F - 1 - i * .34, 1.2, (9 - i) * .34 - hondo, .36, 0xb9b2a4);
  if (e.medianera) o.caja('lisa', 0, 3.04, F + .03, W, .035, .035, 0x1d1e20); // cable grapado a la fachada
  if (!porche && !e.plantas.some(p => /[CT]/.test(p)) && r2() < .75) { const x = (r2() < .5 ? -1 : 1) * (W / 2 - .2); o.caja('lisa', x, .15, F + .07, .09, alto - .4, .09, e.bajante ?? 0x6d7174); o.caja('lisa', x, alto - .3, F + .25, .09, .09, .42, e.bajante ?? 0x6d7174); }
  if (e.escalinata) { // de frente, con rellano: a un corredor de la primera planta o a una puerta alzada
    const [x, sube, lado] = e.escalinata, { n: k, y1, h, ini } = escalones(m, e); const vuelo = lado ? 1.2 : 1.6; if (!sube) o.caja('lisa', x, hondo, F + vuelo / 2, W * .6, -hondo, vuelo, 0xb1aa9c);
    if (lado) for (let i = 0; i < k; i++) { // pegada a la fachada
      const X = lado * (ini + (i + .5) * .3), y = y1 - (i + 1) * h, c = e.hierro ?? 0x2c2f31; o.caja(muro, X, hondo, F + .6, .3, y - hondo, 1.2, color); o.caja('lisa', X, y, F + .6, .34, .05, 1.26, 0xb1aa9c);
      for (const z of [F + .04, F + 1.16]) { o.caja('lisa', X, y, z, .04, .95, .04, c); o.caja('lisa', X, y + .9, z, .32, h + .05, .05, c); }
    } else for (let i = 1; i < k; i++) o.caja('lisa', x, hondo, ini + (i - .5) * .3, 1.2, y1 - i * h - hondo, .3, 0xb1aa9c);
    if (!lado) for (const l of [-1, 1]) for (let i = 0; i < k; i++) { o.caja('lisa', x + l * .58, y1 - i * h, ini + i * .3, .04, .95, .04, e.hierro ?? 0x2c2f31); o.caja('lisa', x + l * .58, y1 - i * h + .9, ini + i * .3, .05, h + .05, .32, e.hierro ?? 0x2c2f31); }
    if (!sube && lado) { const w = W * .6; o.caja('lisa', x, .85, F + 1.1, w, .1, .14, 0xece8dc); for (let i = 0; i <= w / .28; i++) o.caja('lisa', x - w / 2 + .05 + i * .28, 0, F + 1.1, .1, .85, .1, 0xece8dc); } else if (!sube) for (const l of [-1, 1]) { const w = W * .3 - .6; o.caja('lisa', x + l * (.6 + w / 2), .85, F + 1.5, w, .1, .14, 0xece8dc); for (let i = 0; i <= w / .28; i++) o.caja('lisa', x + l * (.65 + i * .28), 0, F + 1.5, .1, .85, .1, 0xece8dc); }
  }
  tejado(o, e, W, D, alto, muro, color, r);
}
function tejado(o, e, W, D, y, muro, color, r) {
  if (e.tejado === 'hastial') { const [x, , z, c, s] = o.o, y0 = o.o[1]; o.origen(x, y0, z, Math.atan2(s, c) + Math.PI / 2); tejado(o, { ...e, tejado: 'dos' }, D, W, y, muro, color, r); return; } // cumbrera hacia la calle
  const v = e.medianera ? .04 : .5, vu = e.plantas.some(p => p.includes('C')) ? 1.35 : .55, z1 = D / 2 + vu, P = (...p) => o.poli('teja', p), alero = (x, z) => { o.caja('lisa', 0, y - .12, 0, x * 2, .14, z * 2, e.alero ?? 0x6b5646, true); for (const l of [-1, 1]) o.caja('lisa', 0, y - .02, l * (z + .06), x * 2, .12, .12, e.bajante ?? 0x5d6164, true); };
  if (e.tejado === 'mansarda') {
    const a = W / 2 + .3, b = D / 2 + .3, h = 2.3, c = a - 1.1, d = b - 1.1, cum = y + h + 1.3, f = Math.max(0, c - d); alero(a, b);
    P([-a, y, b], [a, y, b], [c, y + h, d], [-c, y + h, d]); P([a, y, -b], [-a, y, -b], [-c, y + h, -d], [c, y + h, -d]); P([a, y, b], [a, y, -b], [c, y + h, -d], [c, y + h, d]); P([-a, y, -b], [-a, y, b], [-c, y + h, d], [-c, y + h, -d]);
    P([-c, y + h, d], [c, y + h, d], [f, cum, 0], [-f, cum, 0]); P([c, y + h, -d], [-c, y + h, -d], [-f, cum, 0], [f, cum, 0]); P([c, y + h, d], [c, y + h, -d], [f, cum, 0]); P([-c, y + h, -d], [-c, y + h, d], [-f, cum, 0]);
    for (let i = 0; i < Math.floor(W / 4.2); i++) for (const l of [-1, 1]) { const x = (i + .5) * W / Math.floor(W / 4.2) - W / 2; o.caja('lisa', x, y + .35, l * (b - .75), 1.5, 1.6, 1.2, 0xe3d3b2); o.caja('vidrio', x, y + .55, l * (b - .72), 1.1, 1.15, 1.24, 0xffffff); o.caja('teja', x, y + 1.95, l * (b - .75), 1.8, .12, 1.5, 0xffffff); }
  } else if (e.tejado === 'cuatro') {
    const a = W / 2 + vu, b = D / 2 + vu, m = Math.min(a, b), cum = y + m * .5, fx = a - m, fz = b - m; alero(a, b);
    P([-a, y, b], [a, y, b], [fx, cum, fz], [-fx, cum, fz]); P([a, y, -b], [-a, y, -b], [-fx, cum, -fz], [fx, cum, -fz]); P([a, y, b], [a, y, -b], [fx, cum, -fz], [fx, cum, fz]); P([-a, y, -b], [-a, y, b], [-fx, cum, fz], [-fx, cum, -fz]);
    for (let i = 0; i < (e.buhardas || 0); i++) { const x = (i - 1) * W * .26, z = b - 2.6; o.caja('lisa', x, y + .8, z, 1.3, 1.1, 1.8, 0x6a4326); o.caja('vidrio', x, y + 1, z + .03, .9, .75, 1.82, 0xffffff); o.poli('teja', [[x - .9, y + 1.8, z + 1.1], [x, y + 2.45, z + 1.1], [x, y + 2.45, z - 1.2], [x - .9, y + 1.8, z - 1.2]].reverse()); o.poli('teja', [[x + .9, y + 1.8, z + 1.1], [x, y + 2.45, z + 1.1], [x, y + 2.45, z - 1.2], [x + .9, y + 1.8, z - 1.2]]); }
  } else { // a dos aguas, con la cumbrera paralela a la calle
    const a = W / 2 + v, inc = Math.min(.5, 3.4 / (D / 2)), cum = y + D / 2 * inc, ya = y - vu * inc, w = W / 2, g = .16;
    P([-a, ya + g, z1], [a, ya + g, z1], [a, cum + g, 0], [-a, cum + g, 0]); P([a, ya + g, -z1], [-a, ya + g, -z1], [-a, cum + g, 0], [a, cum + g, 0]);
    for (const l of [-1, 1]) { o.poli('lisa', [[-a, cum, 0], [a, cum, 0], [a, ya, l * z1], [-a, ya, l * z1]][l > 0 ? 'slice' : 'reverse'](), e.alero ?? 0x6b5646); if (!e.medianera || l > 0) o.caja('lisa', 0, ya - .02, l * (z1 + .06), a * 2, .13, .12, e.bajante ?? 0x5d6164, true); o.poli('lisa', l > 0 ? [[-a, ya, z1], [a, ya, z1], [a, ya + g, z1], [-a, ya + g, z1]] : [[a, ya, -z1], [-a, ya, -z1], [-a, ya + g, -z1], [a, ya + g, -z1]], 0x4a3d33); }
    const uv = [[0, y], [D, y], [D / 2, cum]]; o.poli(e.frente ? MUROS[e.frente] : muro, [[w, y, D / 2], [w, y, -D / 2], [w, cum, 0]], e.frente ? 0xffffff : color, uv); o.poli(muro, [[-w, y, -D / 2], [-w, y, D / 2], [-w, cum, 0]], color, uv);
    for (const l of [-1, 1]) { const f = [[l * a, ya, z1], [l * a, cum, 0], [l * a, cum + g, 0], [l * a, ya + g, z1]], h = [[l * a, ya, -z1], [l * a, ya + g, -z1], [l * a, cum + g, 0], [l * a, cum, 0]]; for (const q of [f, h]) o.poli('lisa', l > 0 ? q.slice().reverse() : q, 0x4a3d33); }
    if (W > 5) { const x = (r() - .5) * W * .6, l = r() < .5 ? 1 : -1; o.caja('lisa', x, cum - D * .14 * inc * 2, l * D * .16, .7, 1.7, .6, 0xa9836b); o.caja('lisa', x, cum - D * .28 * inc + 1.7, l * D * .16, .9, .12, .8, 0x6f6a64); }
    return;
  }
  o.caja('lisa', W * .22, y + 1.2, -D * .12, .7, 2.2, .6, 0xa9836b);
}

// Cinta de suelo pegada al terreno, con faldón en los bordes
const llanura = (m, x, z) => { let b = 9; for (const p of m.cerca(x, z, 12)) b = Math.min(b, p.d - p.m); return [b, m.altura(x, z) + .1 * Math.min(1, Math.max(0, b - .2))]; }; // metros hasta el asfalto más cercano y altura sin el escalón de su borde
// Explanada de un cruce: asfalto que asoma entre las carreteras y pasa por debajo de ellas. Los lados pueden abrirse: [al principio, al final]
function cruce(o, m, v, [s0, s1, l0, l1]) {
  const ns = Math.ceil(s1 - s0), nl = Math.ceil(Math.max(Math.abs(ladoEn(l1, 0) - ladoEn(l0, 0)), Math.abs(ladoEn(l1, 1) - ladoEn(l0, 1)), 1)), q = {}, c = [1, 1, 1], L = (i, j) => { const a = ladoEn(l0, i / ns), b = ladoEn(l1, i / ns); return a + (b - a) * j / nl; };
  const P = (i, j) => { m.anotado(v, s0 + (s1 - s0) * i / ns, L(i, j), q); const [b, y] = llanura(m, q.x, q.z); return [q.x, y + (b < .15 ? -.04 : .03), q.z]; }, U = (i, j) => [s0 + (s1 - s0) * i / ns, L(i, j)];
  o.origen(0, 0, 0, 0); for (let i = 0; i < ns; i++) for (let j = 0; j < nl; j++) o.poli('asfalto', [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].reverse(), c, [U(i, j), U(i + 1, j), U(i + 1, j + 1), U(i, j + 1)].reverse());
}
function solado(o, m, v, [s0, s1, L0, L1, mat, tinte = 0xffffff], abre) { // `abre`: radio de la esquina de cada punta, donde la entrada se ensancha hacia la carretera
  if (mat === 'cruce') return cruce(o, m, v, [s0, s1, L0, L1]);
  const [l0, l1] = [L0, L1].map(l => ladoEn(l, .5)), lat = (i, j) => { const a = ladoEn(L0, i / ns), b = ladoEn(L1, i / ns); return a + (b - a) * j / nl; };
  const ns = Math.ceil((s1 - s0) / 2), nl = Math.max(1, Math.ceil((l1 - l0) / (abre ? .4 : v.medido ? .75 : 1.5))), q = {}, S = (i, l) => { const t = i / ns, h = Math.abs(l) - Math.min(Math.abs(l0), Math.abs(l1)), [e0, e1] = abre || [0, 0]; return s0 - esquina(e0, h) * (1 - t) + (s1 - s0) * t + esquina(e1, h) * t; }, alta = mat === 'acera' || mat === 'hormigon', alza = alta ? .13 : .03, asienta = v.medido && alta ? -.1 : 0, izq = Math.abs(l0) > Math.abs(l1);
  if (mat === 'hormigon') mat = 'cemento'; // acera de cemento alisado, con el mismo bordillo
  const P = (i, j, baja = 0) => { const l = lat(i, j), s = S(i, l); m.anotado(v, s, l, q); const t = Math.min(1, Math.max(0, (Math.abs(l) - 3.6))); return [q.x, Math.max(m.altura(q.x, q.z) + (v.medido ? asienta : .1 * t), Math.abs(l) < (v.medido ? 4.6 : 6) ? q.y - .02 : -1e9) + alza - baja, q.z]; };
  o.origen(0, 0, 0, 0); const U = (i, j) => { const l = lat(i, j); return [S(i, l), l]; }, c = tinte;
  for (let i = 0; i < ns; i++) { for (let j = 0; j < nl; j++) o.poli(mat, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].reverse(), c, [U(i, j), U(i + 1, j), U(i + 1, j + 1), U(i, j + 1)].reverse());
    o.poli(mat, [P(i, 0), P(i + 1, 0), P(i + 1, 0, .4), P(i, 0, .4)], c); o.poli(mat, [P(i, nl), P(i, nl, .4), P(i + 1, nl, .4), P(i + 1, nl)], c); }
  if (alta) { const j = izq ? nl : 0; for (let i = 0; i < ns; i++) { const a = P(i, j), b = P(i + 1, j); a[1] += .015; b[1] += .015; const h = izq ? -.22 : .22, f = (p, s) => { m.anotado(v, s, (izq ? l1 : l0) + h, q); return [q.x, p[1], q.z]; }, d = f(a, s0 + (s1 - s0) * i / ns), e = f(b, s0 + (s1 - s0) * (i + 1) / ns); o.poli('lisa', izq ? [a, b, e, d] : [a, d, e, b], [0xb9b7b0, 0xaeaca4, 0xc0bdb4][(i * 7 + (s0 | 0)) % 3]); } } // bordillo
}
// Iglesia de una nave: hastial con espadaña mirando a la plaza y escalera exterior a las campanas
function iglesia(o, m, e) {
  const W = e.ancho, D = e.fondo, k = Math.cos(e.fi), s = Math.sin(e.fi), pie = (x, z) => m.altura(e.x + x * k + z * s, e.z - x * s + z * k), y0 = pie(0, D / 2 + .5), hondo = Math.min(pie(-W / 2, -D / 2), pie(W / 2, -D / 2), pie(-W / 2, D / 2), pie(W / 2, D / 2)) - y0 - .8;
  const w = W / 2, F = D / 2, caida = e.caida ?? .62, alto = e.paredes ?? 4.1, cum = alto + w * caida, P = (pts, c = 0xffffff) => o.poli('sillar', pts, c), claro = 0xc6bfae; o.origen(e.x, y0, e.z, e.fi);
  for (const l of [-1, 1]) { const q = [[l * w, hondo, F], [l * w, hondo, -F], [l * w, alto, -F], [l * w, alto, F]]; P(l > 0 ? q : q.reverse()); for (const z of [-.28, .05]) { o.caja('lisa', l * w, 2, z * D, .12, 1.3, .8, claro); o.caja('vidrio', l * w, 2.12, z * D, .16, 1.06, .55); } }
  P([[w, hondo, -F], [-w, hondo, -F], [-w, alto, -F], [0, cum, -F], [w, alto, -F]]);
  const a = w + .4, ya = alto - .4 * caida, g = .16; for (const l of [-1, 1]) { const t = [[l * a, ya + g, F - .5], [l * a, ya + g, -F - .3], [0, cum + g, -F - .3], [0, cum + g, F - .5]]; o.poli('teja', l > 0 ? t : t.reverse()); o.caja('lisa', l * a, ya, -.4, .08, g, D - .4, 0x4a3d33); }
  // hastial: más alto que el tejado, rematado en plano donde apoya la espadaña
  const b = 1.75, hb = cum + 1, H = [[-w - .05, hondo], [w + .05, hondo], [w + .05, alto + .35], [b, hb], [-b, hb], [-w - .05, alto + .35]], z1 = F + .06, z0 = F - .62;
  P(H.map(([x, y]) => [x, y, z1])); P(H.map(([x, y]) => [x, y, z0]).reverse()); H.forEach(([x, y], i) => { const [u, t] = H[(i + 1) % H.length]; P([[x, y, z1], [x, y, z0], [u, t, z0], [u, t, z1]], i > 1 ? claro : 0xffffff); });
  if (e.portada) { // puerta negra en arco, con su rosca de dovelas
    const R = .68, yr = 1.55, A = (r, i, z) => [Math.cos(i * Math.PI / 12) * r, yr + Math.sin(i * Math.PI / 12) * r, z1 + z]; o.caja('lisa', 0, -.3, z1, R * 2, yr + .3, .05, 0x1b1c1e); for (const l of [-1, 1]) { o.caja('sillar', l * (R + .2), -.3, z1, .4, yr + .3, .14, claro); o.caja('lisa', l * .26, 1.3, z1 + .03, .34, .5, .03, 0x565a5e); } o.caja('lisa', 0, -.3, z1 + .02, .03, yr + .9, .05, 0x0c0d0e);
    for (let i = 0; i < 12; i++) { o.poli('lisa', [[0, yr, z1 + .025], A(R, i, .025), A(R, i + 1, .025)], 0x1b1c1e); o.poli('lisa', [A(R, i, .07), A(R + .4, i, .07), A(R + .4, i + 1, .07), A(R, i + 1, .07)], i % 2 ? claro : 0xb8b09f); }
  } else { o.caja('lisa', 0, 2.6, z1, .5, 1, .08, claro); o.caja('lisa', 0, 2.7, z1 + .01, .22, .8, .1, 0x1c1d1f); }
  const zc = F - .28, caja = (x, y, an, al, fo = .6, c = 0xffffff, mat = 'sillar') => o.caja(mat, x, y, zc, an, al, fo, c, true), arco = (x, y, an, al) => { for (let i = 0; i < 7; i++) { const f0 = i / 7 * Math.PI, f1 = (i + 1) / 7 * Math.PI, R = an / 2, xs = [x + Math.cos(f0) * R, x + Math.cos(f1) * R], ys = [y + Math.sin(f0) * R, y + Math.sin(f1) * R]; for (const l of [-1, 1]) { const q = [[xs[0], ys[0], zc + l * .3], [xs[0], y + al, zc + l * .3], [xs[1], y + al, zc + l * .3], [xs[1], ys[1], zc + l * .3]]; P(l > 0 ? q : q.reverse()); } P([[xs[0], ys[0], zc + .3], [xs[1], ys[1], zc + .3], [xs[1], ys[1], zc - .3], [xs[0], ys[0], zc - .3]], 0xb0a99a); } };
  const campana = (x, y, t) => { for (const [dy, an, al] of [[0, .62, .1], [.1, .5, .16], [.26, .4, .2], [.46, .26, .1]]) o.caja('lisa', x, y + dy * t, zc, an * t, al * t, an * t, 0x5a5136, true); o.caja('lisa', x, y + .56 * t, zc, .9 * t, .12 * t, .16, 0x4a3629, true); };
  caja(0, hb, 3.7, .2, .8, claro, 'lisa'); for (const x of [-1.45, 0, 1.45]) caja(x, hb + .2, x ? .5 : .46, 1.25); for (const x of [-.715, .715]) { arco(x, hb + 1.45, .97, .7); campana(x, hb + .65, .95); } for (const x of [-1.45, 0, 1.45]) caja(x, hb + 1.45, x ? .5 : .46, .7);
  caja(0, hb + 2.15, 3.8, .2, .84, claro, 'lisa'); for (const x of [-.55, .55]) caja(x, hb + 2.35, .36, .95); arco(0, hb + 2.8, .74, .5); caja(0, hb + 3.3, 1.7, .16, .76, claro, 'lisa'); campana(0, hb + 2.42, .55);
  for (const x of [-1.55, 1.55]) { caja(x, hb + 2.35, .34, .45, .34, claro, 'lisa'); caja(x, hb + 2.8, .16, .4, .16, claro, 'lisa'); } for (const [y, t] of [[3.46, .7], [3.7, .45], [3.95, .22]]) caja(0, hb + y, t, .26, t, claro, 'lisa'); caja(0, hb + 4.2, .05, .75, .05, 0x2c2f31, 'lisa'); caja(0, hb + 4.62, .4, .05, .05, 0x2c2f31, 'lisa');
  const x = -w - .65, n = e.portada ? 0 : 20; for (let i = 0; i < n; i++) { const h = (i + 1) / n * alto; o.caja('sillar', x, hondo, F - 6.6 + i * .32, 1.2, h - hondo, .32, 0xcfc8b8); o.caja('lisa', x - .56, h, F - 6.6 + i * .32, .03, .9, .03, 0x2c2f31); o.caja('lisa', x - .56, h + .86, F - 6.6 + i * .32, .04, .22, .33, 0x2c2f31); }
}
// El firme de un atajo, a ras de lo que pisa el coche y con faldón. `asfalto`: metros del principio que aún son del cruce
function atajo(o, m, a) {
  const q = {}, nj = 4, n = Math.round(a.largo), f = [], uv = (i, j) => [i, (j / nj - .5) * 2 * m.semi(a, i)]; o.origen(0, 0, 0, 0);
  for (let i = 0; i <= n; i++) { const l = []; for (let j = 0; j <= nj; j++) { m.punto(a, i, (j / nj - .5) * 2 * m.semi(a, i), q); let b = 9; for (const p of m.cerca(q.x, q.z, 9)) b = Math.min(b, p.d - p.m); l.push([q.x, m.altura(q.x, q.z) + (b < .15 ? -.04 : .035), q.z, b]); } f.push(l); }
  const P = (i, j, baja = 0) => [f[i][j][0], f[i][j][1] - baja, f[i][j][2]];
  for (let i = 0; i < n; i++) { const mat = i < a.asfalto ? 'asfalto' : a.suelo, c = i < a.asfalto ? 0xffffff : a.tinte;
    for (let j = 0; j < nj; j++) if (f[i][j][3] > -.6 || f[i + 1][j + 1][3] > -.6) o.poli(mat, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].reverse(), c, [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)].reverse());
    if (f[i][0][3] > .2) o.poli(mat, [P(i, 0), P(i + 1, 0), P(i + 1, 0, .3), P(i, 0, .3)], c); if (f[i][nj][3] > .2) o.poli(mat, [P(i, nj), P(i, nj, .3), P(i + 1, nj, .3), P(i + 1, nj)], c); }
}
function calleja(o, m, { filas, suelo = 'asfalto', tinte = 0xffffff, raso }) { // la planta viene de asentar.js; junto a la carretera baja hasta meterse debajo
  const nj = 4, f = filas.map(([a, b]) => Array.from({ length: nj + 1 }, (_, j) => { const x = a[0] + (b[0] - a[0]) * j / nj, z = a[1] + (b[1] - a[1]) * j / nj; let c = 9; for (const p of m.cerca(x, z, 12)) c = Math.min(c, p.d - p.m); return [x, m.altura(x, z) + (c < .15 ? -.04 : .03 + (raso ? 0 : .08) * Math.min(1, Math.max(0, c - .2) / 2)), z, c]; })), P = (i, j) => f[i][j].slice(0, 3); o.origen(0, 0, 0, 0);
  for (let i = 1; i < f.length; i++) for (let j = 0; j < nj; j++) { if ([f[i - 1][j], f[i][j], f[i][j + 1], f[i - 1][j + 1]].every(p => p[3] < -.6)) continue; o.poli(suelo, [P(i - 1, j), P(i, j), P(i, j + 1), P(i - 1, j + 1)].reverse(), tinte, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].reverse()); }
}

function cierre(o, m, v, { s0, s1, lat, alto, tipo, remate, n, puntos }, setos) {
  const mat = { seca: 'seca', piedra: 'piedra', ladrillo: 'ladrillo', sillar: 'sillar', laja: 'laja', tapia: 'laja', ocre: 'revoco', cemento: 'revoco', bloque: 'revoco', cal: 'revoco', arena: 'sillar' }[tipo], REJAS = ['reja', 'blanca', 'malla', 'verde', 'granate', 'laminas', 'celosia', 'gris', 'oxido', 'trama'], reja = tipo === 'cancela' || REJAS.includes(tipo) ? tipo : REJAS.includes(remate) ? remate : null;
  const col = { reja: 0x1f2224, cancela: 0x5b6063, blanca: 0xe9e7df, malla: 0x59705c, verde: 0x3d6b4c, granate: 0x6a2326, laminas: 0x84918a, celosia: 0xb5673c, gris: 0x8d9194, oxido: 0x6d4a35, trama: 0x24383c }[reja], liso = { madera: 0x7a4636, pintada: 0xb4cf96, porton: 0x454a50, marron: 0x9a7d6c, blanco: 0xdcd9cf, jersey: 0xc6c2b8, boj: 0x27401f, chapa: 0x37516b, cesped: 0x2f6a35, fotinia: 0x2b4420 }[tipo], macizo = mat || liso !== undefined;
  for (let i = 0; i < n; i++) {
    const a = puntos ? puntos[i] : m.anotado(v, s0 + (s1 - s0) * i / n, lat, {}), b = puntos ? puntos[i + 1] : m.anotado(v, s0 + (s1 - s0) * (i + 1) / n, lat, {}), ya = m.altura(a.x, a.z), yb = m.altura(b.x, b.z), y = Math.min(ya, yb), L = Math.hypot(b.x - a.x, b.z - a.z), fi = -Math.atan2(b.z - a.z, b.x - a.x);
    o.origen((a.x + b.x) / 2, y, (a.z + b.z) / 2, fi);
    if (tipo === 'bionda') { o.caja('lisa', 0, .42, 0, L + .06, .32, .07, 0xb4babd); o.caja('lisa', 0, .55, 0, L + .06, .05, .11, 0x9ba2a6); o.caja('lisa', -L / 2, -.3, .08, .1, 1.05, .1, 0x9ba2a6); continue; } // quitamiedos
    if (tipo === 'alambre') { o.caja('lisa', -L / 2, -.35, 0, .08, alto + .35 + (i * .37 % .2), .08, [0x8a7d6a, 0x766a58, 0x9a8e7c][i % 3]); for (const y of [.35, .68, 1]) o.caja('lisa', 0, alto * y - .04, 0, L, .012, .012, 0x8d9194); continue; } // estacas de madera y tres hilos
    if (tipo === 'cinta') { if (i % 3 === 0) o.caja('lisa', -L / 2, ya - y - .3, 0, .035, alto + .4, .035, 0x6b5a48); const P = (k, h, z) => [k * L / 2, (k < 0 ? ya : yb) - y + alto + h, z]; for (const z of [.008, -.008]) { const q = [P(-1, 0, z), P(1, 0, z), P(1, .035, z), P(-1, .035, z)]; o.poli('lisa', z > 0 ? q : q.reverse(), 0xeceae2); } continue; } // pastor eléctrico: varillas y una cinta blanca
    const h = alto + Math.abs(ya - yb); if (tipo === 'seca') { // el núcleo; las piedras las pone piedras.js
      const g = .15, x = L / 2 + .02, llano = aNivel(remate), pa = ya - y, pb = yb - y, ta = llano ? h - .07 : pa + alto - .1, tb = llano ? h - .07 : pb + alto - .1, q = [[-x, pa - .5], [x, pb - .5], [x, tb], [-x, ta]];
      o.poli(mat, q.map(([u, w]) => [u, w, g])); o.poli(mat, q.map(([u, w]) => [u, w, -g]).reverse()); o.poli(mat, [[-x, ta, g], [x, tb, g], [x, tb, -g], [-x, ta, -g]]); o.poli(mat, [[x, pb - .5, g], [x, pb - .5, -g], [x, tb, -g], [x, tb, g]]); o.poli(mat, [[-x, pa - .5, -g], [-x, pa - .5, g], [-x, ta, g], [-x, ta, -g]]);
    } else if (macizo) { o.caja(mat || 'lisa', 0, -.5, 0, L + .06, h + .5, tipo === 'boj' || tipo === 'fotinia' ? 1 : ['chapa', 'cesped', 'porton', 'marron'].includes(tipo) ? .08 : .36, mat ? { ladrillo: 0xd2b684, ocre: 0xd8c09a, cemento: 0x9c968a, bloque: 0xaaa69d, cal: 0xddd6c6, arena: 0xe8d2a4 }[tipo] ?? 0xffffff : liso); if (tipo === 'jersey') o.caja('lisa', 0, -.1, 0, L + .02, .42, .62, liso); if (mat) o.caja('lisa', 0, h, 0, L + .06, .08, .46, tipo === 'tapia' || tipo === 'ocre' ? 0xe6e2d8 : 0xb2aca0); }
    if (tipo === 'calado') { for (let y = 0; y < h; y += .3) { o.caja('revoco', 0, y - (y ? 0 : .4), 0, L, y ? .07 : .47, .14, 0xa9a59b); for (let x = -L / 2 + (y / .3 & 1 ? .15 : 0); x < L / 2; x += .3) o.caja('revoco', x, y + .07, 0, .07, .23, .12, 0xa39f95); } o.caja('revoco', 0, h, 0, L, .09, .18, 0xa9a59b); } // celosía de bloques de cemento
    if (remate === 'balaustre') { o.caja('lisa', 0, h + .08, 0, L, .08, .2, 0xe9e5da); o.caja('lisa', 0, h + .78, 0, L, .1, .22, 0xe9e5da); for (let x = -L / 2 + .12; x < L / 2; x += .25) o.torno('lisa', x, h + .16, 0, [[.05, 0], [.075, .16], [.04, .42], [.055, .62]], 0xe9e5da, 6); }
    if (reja) { const y1 = macizo ? h : 0, H = tipo === reja ? alto : 1, grueso = { malla: .02, oxido: .012, laminas: .1, celosia: .07, trama: .07 }[reja] ?? .035, ancha = reja === 'malla' || reja === 'oxido', paso = ancha ? .33 : .16;
      for (const yy of [.1, H - .05]) o.caja('lisa', 0, y1 + yy, 0, L, .05, .05, col); for (let x = -L / 2; x < L / 2; x += paso) o.caja('lisa', x, y1, 0, grueso, H, grueso, col); if (ancha) for (let q = .3; q < H; q += .3) o.caja('lisa', 0, y1 + q, 0, L, .012, .012, col); if (reja === 'trama') for (let q = .2; q < H - .1; q += .16) o.caja('lisa', 0, y1 + q, 0, L, .07, .03, col); o.caja('lisa', -L / 2, y1, 0, .09, H + .08, .09, col); }
    for (const [que, H, y1] of [[tipo, alto, 0], [remate, .9, macizo ? h : 0]]) if (que === 'trenza' || que === 'trenzada') { const c = que === 'trenza' ? 0x6e4438 : 0x6f7478, k = Math.max(1, Math.round(L / .85)), w = L / k, r = Math.round(H / .2); for (let x = 0; x <= k; x++) o.caja('lisa', -L / 2 + x * w, y1, 0, .05, H, .06, c); for (let x = 0; x < k; x++) for (let j = 0; j < r; j++) o.caja('lisa', -L / 2 + (x + .5) * w, y1 + .04 + j * (H - .04) / r, (x + j) % 2 ? .045 : -.045, w, H / r - .02, .02, c); } // tablones trenzados entre pies derechos
    if (remate === 'brezo') for (let k = 0, x; (x = -L / 2 + k * .05) < L / 2; k++) { const r = Math.abs(Math.sin(k * 12.9898 + i * 78.233) * 43758.5) % 1; o.caja('lisa', x, h - .05, 0, .055, 1.1 + r * .1, .04 + r * .03, [0x857767, 0x74685a, 0x928371, 0x695e52, 0x7c6f60][r * 5 | 0]); }
    if (tipo === 'boj' || tipo === 'fotinia') for (let x = -L / 2 + .35; x < L / 2; x += .7) for (const [y, z, k] of [[.05, .5], [.05, -.5], [.75, .5], [.75, -.5], [1.4, .42], [1.4, -.42], [h - .3, 0], ...(alto > 1.7 ? [[.4, .52], [.4, -.52], [1.08, .47], [1.08, -.47]] : []), ...(tipo === 'fotinia' ? [[h - .15, .3, 1], [h - .2, -.35, 1]] : [])]) { const p = o.punto([x, y, z]), g = fi + (x * 7.3 + y * 5.1 + i) % .9; if (k) setos.rojas.push([p[0], p[1], p[2], g, .8, .2, .3]); else setos.push(p[0], p[1], p[2], g); } // seto macizo, de la altura que se diga; el de fotinia echa los brotes rojos
    if (remate === 'seto') for (let x = -L / 2 + .6; x < L / 2; x += 1.2) { const p = o.punto([x, macizo ? h - .1 : -.1, 0]); setos.push(p[0], p[1], p[2], fi); }
  }
}

// Aparcados: tres carrocerías (compacto, todocamino y berlina). La chapa lleva el color de cada uno; lunas, ruedas, faros y molduras van en otra malla con sus colores
const TURISMOS = [
  { L: 4.05, capo: .86, cintura: .94, techo: 1.46, base: [-1.95, 1.0], alto: [-1.5, .12], ejes: [-1.24, 1.27], R: .315, bajo: .24 },
  { L: 4.4, capo: 1.02, cintura: 1.08, techo: 1.7, base: [-2.1, 1.05], alto: [-1.75, .22], ejes: [-1.3, 1.36], R: .36, bajo: .3 },
  { L: 4.5, capo: .84, cintura: .93, techo: 1.42, base: [-1.75, .95], alto: [-.95, .08], ejes: [-1.32, 1.4], R: .315, bajo: .22 },
];
function turismo({ L, capo, cintura, techo, base: [b0, b1], alto: [t0, t1], ejes, R, bajo }) {
  const F = L / 2, A = 1.72, ra = R + .06;
  const perfil = (pts, ancho, bisel = .05) => { const f = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(f, { depth: ancho - bisel * 2, bevelEnabled: true, bevelSize: bisel * .6, bevelThickness: bisel, bevelSegments: 2, steps: 1, curveSegments: 9 }); g.translate(0, 0, -ancho / 2 + bisel); g.deleteAttribute('uv'); return g; };
  const inclina = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > cintura) p.setZ(i, p.getZ(i) * (1 - (y - cintura) * .34)); } g.computeVertexNormals(); return g; };
  const c = new THREE.Shape(); c.moveTo(-F + .05, bajo); for (const x of ejes) { c.lineTo(x - ra, bajo); c.lineTo(x - ra, R); c.absarc(x, R, ra, Math.PI, 0, true); c.lineTo(x + ra, bajo); }
  c.lineTo(F - .06, bajo); c.lineTo(F, .46); c.lineTo(F - .05, capo - .16); c.lineTo(F - .28, capo - .03); c.lineTo(b1 + .02, cintura); c.lineTo(b0, cintura + .02); c.lineTo(-F + .1, cintura - .05); c.lineTo(-F, .62); c.lineTo(-F, .42);
  const montante = (x0, x1, w) => mergeGeometries([-1, 1].map(l => perfil([[x0, cintura - .02], [x0 + w, cintura - .02], [x1 + w, techo - .05], [x1, techo - .05]], .09, .02).translate(0, 0, l * .708))), medio = (b0 + b1) / 2;
  const chapa = mergeGeometries([perfil(c, A, .07), ...[perfil([[t0 - .06, techo - .07], [t1 + .06, techo - .07], [t1 - .1, techo], [t0 + .1, techo - .01]], 1.51, .04), montante(b0 - .02, t0 - .06, .16), montante(b1 - .1, t1 - .06, .09)].map(inclina)]);
  const resto = [], pinta = (g, col) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count, q = new Float32Array(n * 3), [r, v, b] = rgb(col); for (let i = 0; i < n; i++) q.set([r, v, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); resto.push(g); }, caja = (x, y, z, a, h, d, col) => pinta(new THREE.BoxGeometry(a, h, d).translate(x, y, z), col);
  pinta(inclina(perfil([[b0 + .02, cintura - .03], [b1 - .02, cintura - .03], [t1, techo - .06], [t0, techo - .06]], 1.47, .03)), 0x10151a);
  pinta(inclina(new THREE.BoxGeometry(.09, techo - cintura - .06, 1.49).translate(medio - .1, (techo + cintura) / 2 - .02, 0)), 0x0b0c0e);
  for (const x of ejes) for (const l of [-1, 1]) { pinta(new THREE.CylinderGeometry(R, R, .2, 18).rotateX(Math.PI / 2).translate(x, R, l * (A / 2 - .1)), 0x131314); pinta(new THREE.CylinderGeometry(R * .66, R * .7, .03, 14).rotateX(l * Math.PI / 2).translate(x, R, l * (A / 2 + .002)), 0x9ea2a6); pinta(new THREE.CylinderGeometry(R * .2, R * .2, .04, 8).rotateX(Math.PI / 2).translate(x, R, l * (A / 2 + .004)), 0x3a3d40); for (let k = 0; k < 5; k++) { const f = k * 1.2566 + .6; caja(x + Math.cos(f) * R * .45, R + Math.sin(f) * R * .45, l * (A / 2 + .006), .075, .075, .025, 0x1b1c1d); } }
  for (const l of [-1, 1]) { caja(F - .1, capo - .16, l * .62, .2, .13, .34, 0xe9ecee); caja(-F + .03, .76, l * .68, .1, .22, .24, 0x9c1218); caja(b1 - .12, cintura + .07, l * (A / 2 + .07), .1, .13, .18, 0x17181a); for (const x of [medio - .35, medio + .55]) caja(x, cintura - .13, l * (A / 2 + .005), .14, .025, .03, 0x26282a); caja(0, bajo + .03, l * (A / 2 - .02), ejes[1] - ejes[0] - ra * 2, .09, .05, 0x1a1b1c); }
  caja(F - .02, .36, 0, .08, .16, 1.3, 0x17181a); caja(F - .01, capo - .2, 0, .06, .09, .8, 0x17181a); caja(-F + .01, .36, 0, .08, .16, 1.4, 0x17181a); for (const x of [F + .03, -F - .02]) caja(x, .5, 0, .02, .11, .5, 0xe8e8e2);
  return [chapa, mergeGeometries(resto)];
}
function coches(grupo, lista) {
  const rodales = [], M = new THREE.Matrix4(), mats = [new THREE.MeshStandardMaterial({ roughness: .34, metalness: .2 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .1 })].map(perforable);
  TURISMOS.forEach((T, t) => { const l = lista.filter(c => c.tipo === t); if (!l.length) return;
    const R = new Rodal(grupo, turismo(T).map((g, j) => [g, mats[j], { tinte: !j }]), l.length); for (const c of l) { M.makeRotationY(-c.ang); M.setPosition(c.x, c.y + .05, c.z); R.poner(M, C.set(c.color)); } rodales.push(R); });
  return rodales;
}

// Metros entre los que árboles y setos dejan paso a su versión sencilla, y hasta dónde se dibuja esta
const SENCILLO = movil ? [70, 90] : [200, 240], PERDIDO = movil ? 900 : Infinity, SETO_PERDIDO = movil ? 420 : 1200, PARTE = movil ? .45 : 1;
function arboles(grupo, hojas, lista) {
  const bolas = (sem, n, f) => { const r = azar(sem); return Array.from({ length: n }, (_, i) => f(i / (n - 1), i * 2.4, r)); };
  const esp = { // de cada uno: copa y tronco sencillos, color y, si los tiene, cómo son sus ramas de cerca (ramas.js)
    platano: [copa(azar(101), bolas(31, 18, (t, a, r) => { const d = Math.sin(Math.min(1, .3 + t * .8) * 2.6) * 2.5 * (.7 + r() * .4); return [Math.cos(a) * d, 3.5 + t * 4.4, Math.sin(a) * d, 1.05 + r() * .4]; }), 15, .52, 'roble'), tronco([[0, -.5, 0, 4.4, .25, .17, .02, -.02], [0, 2.7, 0, 2.8, .13, .05, .6, .3], [0, 2.8, 0, 2.8, .13, .05, -.5, -.55], [0, 3, 0, 3, .12, .04, .1, .6], [0, 3.1, 0, 2.6, .11, .04, -.55, .4]], '#a39a83', '#bdb59b'), (t) => C.setRGB(.32 + t * .08, .47 + t * .08, .38 + t * .06), { pie: .26, rama: 2.5, sube: .9, serpea: .12 }],
    nogal: [copa(azar(102), bolas(37, 15, (t, a, r) => { const d = Math.sqrt(1 - t * .75) * 2.2 * (.6 + r() * .5); return [Math.cos(a) * d, 2.6 + t * 3.2, Math.sin(a) * d, .95 + r() * .4]; }), 16, .5, 'roble'), tronco([[0, -.5, 0, 3.2, .22, .15, .05, .03], [0, 1.9, 0, 2.4, .13, .05, .7, .3], [0, 1.8, 0, 2.4, .13, .05, -.6, -.6], [0, 2.2, 0, 2.6, .1, .04, .1, .6]], '#574c40', '#6d6152'), (t) => C.setRGB(.36 + t * .16, .46 + t * .1, .36 + t * .08), { pie: .23, rama: 1.7, sube: .75, serpea: .16 }],
    chopo: [copa(azar(103), bolas(41, 17, (t, a, r) => { const d = (1.25 - t * .85) * (.6 + r() * .5); return [Math.cos(a) * d, 2 + t * 8.4, Math.sin(a) * d, .8 + r() * .35]; }), 17, .42, 'mata'), tronco([[0, -.6, 0, 9.5, .18, .05, .01, .01], [0, 2.4, 0, 2.2, .07, .03, .5, .2], [0, 3.6, 0, 2.2, .07, .03, -.4, -.4]], '#6f6a5a', '#8b8672'), (t) => C.setRGB(.38 + t * .16, .52 + t * .1, .42 + t * .1), { pie: .19, rama: 1.3, sube: 1.5, serpea: .05, hoja: 'mata', tam: .28 }],
    conifera: [copa(azar(104), bolas(43, 22, (t, a, r) => { const d = (2 - t * 1.95) * (.7 + r() * .4); return [Math.cos(a) * d, 1.3 + t * 8, Math.sin(a) * d, 1.05 - t * .55 + r() * .12]; }), 19, .5, 'pino', { aplasta: .6, sombra: .34 }), tronco([[0, -.5, 0, 9.4, .2, .04, 0, 0]], '#4d4035', '#5c4c3f'), (t) => C.setRGB(.38 + t * .1, .56 + t * .1, .46), { pie: .2, rama: .6, sube: .15, serpea: .02, hoja: 'pino', tam: .31, cubre: 30, aplasta: .6, sombra: .34 }],
    ciruelo: [copa(azar(105), bolas(47, 12, (t, a, r) => { const d = Math.sqrt(1 - t * .7) * 1.5 * (.6 + r() * .5); return [Math.cos(a) * d, 2 + t * 2.3, Math.sin(a) * d, .7 + r() * .3]; }), 24, .36, 'mata'), tronco([[0, -.4, 0, 2.4, .12, .08, .03, 0], [0, 1.5, 0, 1.6, .07, .03, .6, .3], [0, 1.5, 0, 1.6, .07, .03, -.6, -.4]], '#3d2f2c', '#4a3835'), (t) => C.setRGB(.30 + t * .06, .055, .42), { pie: .13, rama: 1.2, sube: .9, serpea: .14, hoja: 'mata', tam: .25 }],
  };
  esp.zarza = [copa(azar(106), bolas(53, 9, (t, a, r) => { const d = Math.sqrt(t) * 1.5; return [Math.cos(a) * d, .35 + (1 - t) * .9 + r() * .3, Math.sin(a) * d, .6 + r() * .3]; }), 20, .34, 'mata'), tronco([[0, -.3, 0, .8, .05, .03, .1, 0]], '#4a4034', '#5a5042'), (t) => C.setRGB(.36 + t * .12, .46 + t * .08, .34)];
  esp.parra = [copa(azar(107), bolas(59, 13, (t, a, r) => [(t - .5) * 3.6, 2.1 + Math.sin(t * 3.1) * .7 + (r() - .5) * .5, (r() - .5) * .5, .45 + r() * .25]), 20, .34, 'roble'), tronco([[0, -.3, 0, 2.6, .07, .04, .15, 0], [0, 1.5, 0, 1.4, .04, .02, -.9, 0], [0, 1.5, 0, 1.4, .04, .02, .9, 0]], '#4a3a2c', '#5e4c3a'), (t) => C.setRGB(.36 + t * .1, .54 + t * .08, .3)];
  const rodales = [], M = new THREE.Matrix4();
  const funde = (como) => [fundir(perforable(follaje(hojas)), como), ...[false, true].map(p => fundir(perforable(corteza(p)), como))], medio = funde({ nace: detalle, muere: SENCILLO }), siempre = funde({ muere: SENCILLO }), lejos = funde({ nace: SENCILLO }), junto = funde({ muere: detalle });
  for (const [k, [g, tr, tinte, ramas]] of Object.entries(esp)) {
    const l = lista.filter(a => a.tipo === k), pino = k === 'conifera' ? 2 : 1; if (!l.length) continue; let D = null; const cerca = ramas ? medio : siempre, piezas = [[g, cerca[0], { tinte: true, parte: PARTE }], [tr, cerca[pino]]]; barajar(g, azar(3));
    const R = new Rodal(grupo, piezas, l.length, { desde: ramas && (() => detalle.value.x), hasta: () => SENCILLO[1] }), L = new Rodal(grupo, [[aligerar(g, 7), lejos[0], { tinte: true }], [soloGuia(tr), lejos[pino]]], l.length, { sombra: false, desde: () => SENCILLO[0], hasta: () => PERDIDO });
    if (ramas) { const de = crecer(azar(200 + g.bolas.length), g.bolas, { ...ramas, hoja: CELDA_HOJA[ramas.hoja || 'roble'], colores: tr.colores }); D = new Rodal(grupo, [[de.copa, junto[0], { tinte: true }], [de.tronco, junto[pino]]], l.length, { sombra: false, hasta: () => detalle.value.y }); rodales.push(D); }
    rodales.push(R, L);
    for (const a of l) { M.makeRotationY(a.giro).scale(new THREE.Vector3(a.tam, a.tam * (.94 + a.t * .14), a.tam)).setPosition(a.x, a.y, a.z); for (const r of [R, L, D]) r?.poner(M, tinte(a.t)); }
  }
  return rodales;
}
function setos(grupo, hojas, lista) { // de cada uno: x, y, z, giro y color
  const M = new THREE.Matrix4(), g = copa(azar(9), [[-.35, .45, 0, .52], [.35, .45, 0, .52], [-.3, 1, 0, .5], [.3, 1.02, 0, .5]], 60, .2, 'mata', { sombra: .4 }), mat = (como) => fundir(perforable(follaje(hojas)), como); barajar(g, azar(3));
  const R = new Rodal(grupo, [[g, mat({ muere: SENCILLO }), { tinte: true, parte: PARTE }]], lista.length, { hasta: () => SENCILLO[1] }), L = new Rodal(grupo, [[aligerar(g, 5), mat({ nace: SENCILLO }), { tinte: true }]], lista.length, { sombra: false, desde: () => SENCILLO[0], hasta: () => SETO_PERDIDO });
  for (const [x, y, z, giro, ...c] of lista) { M.makeRotationY(giro).setPosition(x, y, z); C.setRGB(...c); R.poner(M, C); L.poner(M, C); } return [R, L];
}
const follaje = (hojas) => { const m = new THREE.MeshLambertMaterial({ map: hojas, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }); m.onBeforeCompile = (s) => { s.fragmentShader = traslucida(s.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL)); }; return m; };

function marcas(grupo, m, v, lista) { // pintura del suelo: s0, s1, dibujo; un guion final la gira para el carril contrario
  const blanco = '#e9e9e3', dibujo = {
    cebra: [[-3.2, 3.2], 512, 280, (g, w, h) => { g.fillStyle = blanco; for (let i = 0; i < 7; i++) g.fillRect(i * w / 6.6 + 4, 0, w / 13, h); }],
    ovalo: [[.25, 3.1], 200, 490, (g, w, h) => { g.strokeStyle = g.fillStyle = blanco; g.lineWidth = 13; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 9, h / 2 - 9, 0, 0, 6.3); g.stroke(); g.save(); g.translate(w / 2, h / 2); g.scale(1, 2.9); g.font = '700 104px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', 0, 8); g.restore(); }],
    medios: [[.25, 3.1], 256, 260, (g, w, h) => { g.fillStyle = blanco; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * w / 4, j * h / 3, w / 4.6, h / 3.6); }],
    linea: [[.15, 3.2], 64, 32, (g, w, h) => { g.fillStyle = blanco; g.fillRect(0, 0, w, h); }],
    bloques: [[-3.3, 3.3], 512, 260, (g, w, h) => { g.fillStyle = blanco; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * w / 9, j * h / 3, w / 10, h / 3.6); }],
    banda: [[-3.3, 3.3], 512, 78, (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#d9a91c' : '#1b1b1c'; g.fillRect(i * w / 14, 4, w / 14 + 1, h - 8); } }],
  }, q = {};
  for (const [s0, s1, nombre] of lista) {
    const gira = nombre.endsWith('-'), [[a, b], w, h, pinta] = dibujo[nombre.replace('-', '')], [l0, l1] = gira ? [-b, -a] : [a, b], n = Math.ceil(s1 - s0), p = [], u = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const l = l0 + (l1 - l0) * j / 4; m.anotado(v, s0 + (s1 - s0) * i / n, l, q); p.push(q.x, q.y + .05 - .03 * Math.abs(l) / 3.4 + (nombre === 'banda' ? .03 : .012), q.z); u.push(gira ? 1 - j / 4 : j / 4, gira ? 1 - i / n : i / n); if (i < n && j < 4) { const k = i * 5 + j; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura(lienzo(w, h, pinta), { repetir: false }), transparent: true, opacity: .9, depthWrite: false, roughness: .9, side: THREE.DoubleSide, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.receiveShadow = true; grupo.add(o);
  }
}

// Líneas pintadas en un cruce: ancho y puntos [s, metros a la derecha del eje de verdad]
// La pintura de un cruce, en puntos del mundo [este, sur]. asfalto: [puntos], una capa limpia sobre la calzada que tapa las rayas de serie y se difumina por los bordes del polígono;
// raya: [ancho, puntos, trazo, hueco]; curva: lo mismo, redondeada; mancha: [puntos]; texto: [lo que pone, x, z, [hacia dónde va quien lo lee], ancho, largo]
function pintura(grupo, m, lista, ruido) {
  const p = [], idx = [], alto = (x, z) => llanura(m, x, z)[1] + .07, quad = (q) => { const k = p.length / 3; for (const [x, z] of q) p.push(x, alto(x, z), z); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
  const suma = (g, mat, orden = 0) => { const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.renderOrder = orden; grupo.add(o); }, MATE = { roughness: .9, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
  for (const [tipo, ...d] of lista) {
    if (tipo === 'raya' || tipo === 'curva') { let [ancho, pts, trazo = 0, hueco = 0] = d, fase = 0; if (tipo === 'curva') { const C = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); pts = C.getSpacedPoints(Math.ceil(C.getLength() / .7)).map(q => [q.x, q.z]); }
      for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], w = ancho / 2, P = (s, l) => [a[0] + t[0] * s - t[1] * l, a[1] + t[1] * s + t[0] * l], tira = (s0, s1) => { const n = Math.ceil((s1 - s0) / .8); for (let k = 0; k < n; k++) { const u = s0 + (s1 - s0) * k / n, e = s0 + (s1 - s0) * (k + 1) / n; quad([P(u, -w), P(u, w), P(e, -w), P(e, w)]); } };
        if (!trazo) tira(i > 1 ? -w * .5 : 0, i < pts.length - 1 ? L + w * .5 : L); else { for (let s = -fase; s < L; s += trazo + hueco) if (s + trazo > 0) tira(Math.max(0, s), Math.min(L, s + trazo)); fase = (fase + L) % (trazo + hueco); } } }
    else if (tipo === 'mancha') { const k = p.length / 3; for (const [x, z] of d[0]) p.push(x, alto(x, z), z); for (const t of THREE.ShapeUtils.triangulateShape(d[0].map(([x, z]) => new THREE.Vector2(x, z)), [])) idx.push(...t.map(i => i + k)); }
    else if (tipo === 'texto') { const [texto, x, z, [dx, dz], ancho, largo] = d, n = 6, v = [], u = [], c = [], h = Math.hypot(dx, dz), [tx, tz] = [dx / h, dz / h];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const s = (i / n - .5) * largo, l = (j / n - .5) * ancho, a = x + tx * s - tz * l, b = z + tz * s + tx * l; v.push(a, alto(a, b), b); u.push(j / n, i / n); if (i < n && j < n) { const k = i * (n + 1) + j; c.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(c); g.computeVertexNormals();
      suma(g, new THREE.MeshStandardMaterial({ ...MATE, map: textura(lienzo(256, 384, (q, w, a) => { q.fillStyle = '#e9e9e3'; q.font = '700 100px Overpass, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; const M = q.measureText(texto); q.translate(w / 2, a - 8); q.scale((w - 12) / M.width, (a - 16) / M.actualBoundingBoxAscent); q.fillText(texto, 0, 0); }), { repetir: false }), transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide })); }
    else { const pts = d[0], paso = .6, [xs, zs] = [0, 1].map(k => pts.map(q => q[k])), x0 = Math.min(...xs), z0 = Math.min(...zs), nx = Math.ceil((Math.max(...xs) - x0) / paso), nz = Math.ceil((Math.max(...zs) - z0) / paso), v = [], c = [], col = [], n = [], k = new Map();
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + i * paso, z = z0 + j * paso; const d = metido(pts, x, z);
        if (d < 0 || !(m.cerca(x, z, 8).some(q => q.d < q.m) || enCalle(m, x, z) === 2)) continue; k.set(i * 1e4 + j, v.length / 3); v.push(x, alto(x, z) - .025, z); n.push(0, 1, 0); col.push(1, 1, 1, Math.min(1, d / 2.5)); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([a, b]) => k.get(a * 1e4 + b)); if (q.every(a => a !== undefined)) c.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(c);
      suma(g, deFirme(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .45, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), ruido), -1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); suma(g, new THREE.MeshStandardMaterial({ ...MATE, color: 0xd9d9d3, side: THREE.DoubleSide }));
}

const triangulo = () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.42, -.36), new THREE.Vector2(.42, -.36), new THREE.Vector2(0, .4)]), { depth: .03, bevelEnabled: false }), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / .88, .53 + p.getY(i) / .84); g.clearGroups(); const n = p.count, c = []; for (let i = 0; i < n; i += 3) { const k = [0, 1, 2].every(j => p.getZ(i + j) > .029) ? 0 : 1; if (c.at(-1)?.[2] === k) c.at(-1)[1] += 3; else c.push([i, 3, k]); } for (const q of c) g.addGroup(...q); return g; }; // la cara de delante, con el dibujo; lo demás, chapa
function mobiliario(o, grupo, m, { D, v, sitio }, r) {
  const hierro = 0x202325;
  for (const [s, lat] of D.farolas) { // fernandina: basa, fuste fino con anillos y farol troncopiramidal
    const p = sitio(s, lat); o.origen(p.x, p.y, p.z, p.fi); o.torno('lisa', 0, 0, 0, [[.2, -.1], [.2, .12], [.13, .2], [.15, .5], [.09, .72], [.055, .8], [.05, 1.9], [.075, 1.94], [.05, 1.99], [.04, 3.2], [.085, 3.26], [.05, 3.34], [.12, 3.46]], hierro, 10);
    o.torno('luz', 0, 3.47, 0, [[.13, 0], [.21, .44]], 0xfff0cf, 6); o.torno('lisa', 0, 3.9, 0, [[.25, 0], [.25, .04], [.1, .2], [.09, .27], [.03, .32], [.03, .4], [0, .42]], hierro, 6); for (let k = 0; k < 6; k++) { const f = k * 1.0472; for (let q = 0; q < 4; q++) { const R = .14 + q * .022; o.caja('lisa', Math.sin(f) * R, 3.47 + q * .11, Math.cos(f) * R, .02, .115, .02, hierro); } } }
  const cabos = []; for (const [s, lat, luz] of D.postes) { if (s === undefined) { cabos.push(null, null); continue; } const p = sitio(s, lat); o.origen(p.x, p.y, p.z, p.fi); o.torno('lisa', 0, -.4, 0, [[luz ? .15 : .13, 0], [.085, 8.4], [0, 8.42]], luz === undefined ? 0x7d6b55 : 0xb5b0a5, 8); if (luz) { o.caja('lisa', 0, 6.7, .7, .06, .06, 1.4, 0x8d9194); o.caja('luz', 0, 6.62, 1.5, .2, .1, .5, 0xfff0cf, true); } o.caja('lisa', 0, 7.3, 0, 1, .1, .12, 0x6b5a48); cabos.push(o.punto([-.4, 7.5, 0]), o.punto([.4, 7.3, 0])); }
  const hilos = []; for (let i = 0; i + 3 < cabos.length; i++) { const a = cabos[i], b = cabos[i + 2], pts = []; if (!a || !b) continue; // un poste vacío corta el tendido
    for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2.6 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); } hilos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .022, 3)); }
  if (grupo && hilos.length) { const h = new THREE.Mesh(mergeGeometries(hilos), perforable(new THREE.MeshBasicMaterial({ color: 0x26282a }))); h.userData.hasta = 500; grupo.add(h); }
  for (const [s, lat, h, tejadillo, mat = 'piedra', c] of D.pilares) { const p = sitio(s, lat); o.origen(p.x, p.y, p.z, p.fi); o.caja(mat, 0, -.4, 0, .62, h + .4, .62, c); if (tejadillo === 'farol') { o.caja('lisa', 0, h, 0, .78, .1, .78, 0xb2aca0); o.torno('lisa', 0, h + .1, 0, [[.05, 0], [.03, .2]], hierro, 6); o.torno('luz', 0, h + .3, 0, [[.08, 0], [.13, .26]], 0xfff0cf, 6); o.torno('lisa', 0, h + .56, 0, [[.16, 0], [0, .16]], hierro, 6); } else if (tejadillo) { for (const l of [-1, 1]) o.poli('teja', l > 0 ? [[-1.6, h, .9], [1.6, h, .9], [1.3, h + .7, 0], [-1.3, h + .7, 0]] : [[1.6, h, -.9], [-1.6, h, -.9], [-1.3, h + .7, 0], [1.3, h + .7, 0]]); } else o.caja('lisa', 0, h, 0, .78, .12, .78, 0xb2aca0); }
  for (const [s, lat, color = 0x2f6b3c] of D.contenedores) { const p = sitio(s, lat); o.origen(p.x, p.y + .08, p.z, p.fi); const tapa = color === 0x2f6b3c ? 0x27592f : color; // cuba que se abre hacia arriba, con nervios y tapa a dos aguas
    for (const l of [-1, 1]) { const q = [[-.62, .16, l * .4], [.62, .16, l * .4], [.74, 1.1, l * .53], [-.74, 1.1, l * .53]]; o.poli('lisa', l > 0 ? q : q.reverse(), color); const w = [[l * .62, .16, .4], [l * .62, .16, -.4], [l * .74, 1.1, -.53], [l * .74, 1.1, .53]]; o.poli('lisa', l > 0 ? w : w.reverse(), color); for (const x of [-.45, -.15, .15, .45]) o.caja('lisa', x, .3, l * .5, .05, .75, .07, tapa); o.caja('lisa', l * .76, .86, 0, .08, .09, .5, 0x1a1a1b); const z = [[-.79, 1.12, l * .58], [.79, 1.12, l * .58], [.79, 1.36, l * .12], [-.79, 1.36, l * .12]]; o.poli('lisa', l > 0 ? z : z.reverse(), tapa); const e = [[l * .79, 1.12, .58], [l * .79, 1.12, -.58], [l * .79, 1.36, -.12], [l * .79, 1.36, .12]]; o.poli('lisa', l > 0 ? e : e.reverse(), tapa); }
    o.caja('lisa', 0, 1.06, 0, 1.6, .07, 1.17, tapa); o.caja('lisa', 0, 1.34, 0, 1.58, .03, .25, tapa); o.caja('lisa', 0, .7, .53, .5, .22, .02, 0xe4e4df); for (const x of [-.52, .52]) for (const z of [-.3, .3]) o.caja('lisa', x, 0, z, .07, .17, .17, 0x1a1a1b); }
  for (const [s, lat] of D.bancos) { const p = sitio(s, lat); o.origen(p.x, p.y + .12, p.z, p.fi + (lat > 0 ? 0 : 0)); for (const z of [-.16, 0, .16]) o.caja('lisa', 0, .44, z, 1.7, .05, .12, 0x8a5a34); for (const y of [.62, .8]) o.caja('lisa', 0, y, -.28, 1.7, .11, .05, 0x8a5a34); for (const x of [-.7, .7]) { o.caja('lisa', x, 0, 0, .07, .44, .42, hierro); o.caja('lisa', x, .44, -.27, .06, .5, .05, hierro); } }
  for (const [s, lat] of D.sombrillas) {
    const p = sitio(s, lat); o.origen(p.x, p.y + .12, p.z, p.fi); o.caja('lisa', 0, 0, 0, .06, 2.5, .06, 0xd9d4c8); const a = 1.45, y = 2.15, c = 2.75; for (let k = 0; k < 4; k++) { const f = k * Math.PI / 2, R = (x, z) => [x * Math.cos(f) + z * Math.sin(f), -x * Math.sin(f) + z * Math.cos(f)], A = R(-a, a), B = R(a, a); o.poli('lisa', [[A[0], y, A[1]], [B[0], y, B[1]], [0, c, 0]], 0xf0ece0); o.poli('lisa', [[B[0], y, B[1]], [A[0], y, A[1]], [0, c, 0]], 0xd9d4c8); }
    for (const x of [-1, 1]) { o.caja('lisa', x, .7, .1, .75, .05, .75, 0x7d2531, true); o.caja('lisa', x, 0, .1, .07, .7, .07, hierro); for (const z of [-.5, .72]) { o.caja('lisa', x, .42, z, .42, .05, .42, 0x7d2531); o.caja('lisa', x, .47, z + Math.sign(z) * .19, .42, .42, .05, 0x7d2531); for (const q of [-.17, .17]) o.caja('lisa', x + q, 0, z, .04, .42, .34, hierro); } }
  }
  for (const [s, lat] of D.macetas) { const p = sitio(s, lat); o.origen(p.x, p.y + .12, p.z, p.fi); o.torno('lisa', 0, 0, 0, [[.2, 0], [.3, .42], [.33, .43], [.33, .5], [.27, .5], [0, .46]], 0xb5603c, 12); } // la mata la pone asentar.js
  // señales
  const cara = { paso: (g) => { g.fillStyle = '#1550a5'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 110); g.lineTo(12, 110); g.fill(); g.strokeStyle = '#15171a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(66, 46, 4, 0, 6.3); g.moveTo(65, 56); g.lineTo(62, 78); g.lineTo(52, 100); g.moveTo(62, 78); g.lineTo(76, 100); g.stroke(); } };
  cara.peligro = (g) => { g.fillStyle = '#c8202c'; g.beginPath(); g.moveTo(64, 4); g.lineTo(126, 118); g.lineTo(2, 118); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 32); g.lineTo(102, 104); g.lineTo(26, 104); g.fill(); g.fillStyle = '#15171a'; g.fillRect(59, 52, 10, 28); g.fillRect(59, 86, 10, 10); };
  cara.estrecha = (g) => { cara.peligro(g); g.fillStyle = '#fff'; g.fillRect(56, 50, 16, 50); g.strokeStyle = '#15171a'; g.lineWidth = 6; g.lineJoin = 'round'; for (const l of [-1, 1]) { g.beginPath(); for (const [x, y] of [[17, 100], [17, 86], [7, 76], [7, 54]]) g.lineTo(64 + l * x, y); g.stroke(); } };
  cara.ceda = (g) => { cara.peligro(g); g.fillStyle = '#fff'; g.fillRect(56, 50, 16, 50); };
  cara.stop = (g) => { g.fillStyle = '#c8202c'; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(64 + 68 * Math.cos((i + .5) * .7854), 64 + 68 * Math.sin((i + .5) * .7854)); g.fill(); g.fillStyle = '#fff'; g.font = '800 40px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 68); };
  cara.adelantar = (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 6.3); g.fill(); g.strokeStyle = '#c8202c'; g.lineWidth = 15; g.beginPath(); g.arc(64, 64, 54, 0, 6.3); g.stroke(); for (const [x, c] of [[43, '#c8202c'], [85, '#15171a']]) { g.fillStyle = c; g.fillRect(x - 17, 62, 34, 14); g.fillRect(x - 11, 51, 22, 12); g.fillRect(x - 15, 75, 8, 7); g.fillRect(x + 7, 75, 8, 7); } };
  cara.curvas = (g) => { cara.peligro(g); g.fillStyle = '#fff'; g.fillRect(56, 50, 16, 50); g.strokeStyle = '#15171a'; g.lineWidth = 8; g.lineJoin = 'miter'; g.beginPath(); for (const [x, y] of [[56, 100], [56, 82], [72, 72], [72, 56]]) g.lineTo(x, y); g.stroke(); g.fillStyle = '#15171a'; g.beginPath(); g.moveTo(72, 44); g.lineTo(80, 58); g.lineTo(64, 58); g.fill(); };
  cara.ciervo = (g) => { cara.peligro(g); g.fillStyle = '#fff'; g.fillRect(56, 50, 16, 50); g.fillStyle = g.strokeStyle = '#15171a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.ellipse(64, 78, 15, 6, -.35, 0, 6.3); g.fill(); for (const l of [[[52, 82], [42, 92], [38, 98]], [[56, 84], [50, 97]], [[74, 76], [86, 82], [90, 90]], [[72, 78], [80, 90]], [[75, 72], [80, 62], [87, 65]], [[79, 61], [74, 54], [76, 48]], [[80, 61], [83, 52]]]) { g.beginPath(); for (const [x, y] of l) g.lineTo(x, y); g.stroke(); } };
  for (const n of ['20', '30', '40', '70']) cara[n] = (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 6.3); g.fill(); g.strokeStyle = '#c8202c'; g.lineWidth = 16; g.beginPath(); g.arc(64, 64, 53, 0, 6.3); g.stroke(); g.fillStyle = '#15171a'; g.font = '800 62px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 69); };
  for (const [s, lat, nombre, cara4, flechas] of D.senales) { // con un guion final mira a la finca o a la calle de al lado, y desde la carretera se ve por detrás; con un cuarto dato, [este, sur], mira hacia ahí
    const tipo = nombre.replace(/-$/, ''), p = sitio(s, lat); let fi = tipo !== nombre ? Math.atan2(-p.tz * Math.sign(lat), p.tx * Math.sign(lat)) : Math.atan2(-p.tx, -p.tz) + ((lat < 0) !== (tipo === 'flechas') ? Math.PI : 0); if (cara4) fi = Math.atan2(...cara4); o.origen(p.x, p.y, p.z, fi); const panel = tipo === 'curva' || tipo === 'flechas'; if (panel) for (const x of flechas ? [0] : [-.65, .65]) o.caja('lisa', x, -.3, -.05, .07, 1.85, .05, 0x9aa0a4); else if (!['espejo', 'obra', 'redondo', 'letrero'].includes(tipo) && !(tipo === 'rumbos' && flechas) && !tipo.includes(' ')) o.caja('lisa', 0, 0, -.05, .07, 2.9, .05, 0x9aa0a4);
    if (flechas?.placas) { let y = flechas.alto ?? 2.1; if (flechas.disco && grupo) { const gris = new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: .6 }), b = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .03, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [gris, cartel(128, 128, cara[flechas.disco]), gris]); b.position.set(...o.punto([flechas.pies[0], y + .32, 0])); b.rotation.y = fi; b.castShadow = true; grupo.add(b); o.caja('lisa', flechas.pies[0], y, -.06, .07, .5, .05, 0x9aa0a4); } if (tipo === 'letrero') for (const x of flechas.pies) o.caja('lisa', x, -.3, -.06, .07, y + .25, .05, flechas.palo ?? 0x9aa0a4); // placas, de arriba abajo, por detrás de chapa gris
      if (grupo) for (const [a, h, texto, fondo = 0xfbfbf8, tinta = 0x15171a, como] of flechas.placas) { const css = (c) => '#' + c.toString(16).padStart(6, '0'), W = 512, H = Math.max(32, Math.round(W * h / a)), B = Math.min(W, H) * (como === 'pueblo' ? .07 : .04), top = como === 'roja' ? H * .26 : 0;
        const c = cartel(W, H, (g) => { g.fillStyle = como === 'pueblo' ? '#c8202c' : css(tinta); g.fillRect(0, 0, W, H); g.fillStyle = css(fondo); g.fillRect(B, B, W - B * 2, H - B * 2); if (top) { g.fillStyle = '#d23a35'; g.fillRect(B, B, W - B * 2, top); } g.fillStyle = css(tinta); g.textAlign = 'center'; g.textBaseline = 'middle'; const l = texto.split('|'), e = (H - top) / l.length; let q = e * .74; do { g.font = `800 ${q}px Overpass, sans-serif`; q *= .94; } while (l.some(t => g.measureText(t).width > W * .88)); l.forEach((t, k) => g.fillText(t, W / 2, top + e * (k + .54))); if (como === 'rayas') { g.lineWidth = W * .3; g.strokeStyle = css(tinta); for (let y = -W; y < H + W; y += W * .8) { g.beginPath(); g.moveTo(-W * .2, y + W); g.lineTo(W * 1.2, y - W * .2); g.stroke(); } } if (como === 'tachada') { g.strokeStyle = '#c8202c'; g.lineWidth = H * .1; g.beginPath(); g.moveTo(B, H - B); g.lineTo(W - B, B); g.stroke(); } });
        const gris = new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: .6 }), b = new THREE.Mesh(new THREE.BoxGeometry(a, h, .03), [gris, gris, gris, gris, c, gris]); b.position.set(...o.punto([0, y - h / 2, 0])); b.rotation.y = fi; b.castShadow = true; grupo.add(b); y -= h + .03; }
      if (tipo === 'letrero') continue; }
    if (tipo === 'rumbos' && !flechas) { if (grupo) ['BARRIO DE LOMBA', 'SAN MIGUEL DE LOMBA'].forEach((t, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, .3, .04), cartel(512, 90, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#15171a'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#15171a'; g.font = '700 40px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 4); })); b.position.set(...o.punto([.5, 2.6 - i * .36, 0])); b.rotation.y = fi; b.castShadow = true; grupo.add(b); }); continue; }
    if (tipo === 'rumbos') { // panel de flechas, de arriba abajo: [destino, km, hacia dónde apunta, carretera]
      const h = .36, alto = flechas.length > 1 ? 2.75 : 1.75, L = flechas.length > 1 ? 1.65 : 1.3; for (const x of flechas.length > 1 ? [-.45, .45] : [0]) o.caja('lisa', x, -.2, -.04, .07, alto + .2, .05, 0x9aa0a4); if (!grupo) continue;
      flechas.forEach(([t, km, a, via], i) => { const der = a === '>', W = 512, H = W * h / L | 0, punta = H * .5, borde = (g, q) => { g.beginPath(); for (const [x, y] of [[q, q], [W - punta, q], [W - q, H / 2], [W - punta, H - q], [q, H - q]]) g.lineTo(der ? x : W - x, y); g.closePath(); };
        const mat = cartel(W, H, (g) => { borde(g, 1); g.fillStyle = '#15171a'; g.fill(); borde(g, 8); g.fillStyle = '#fbfbf8'; g.fill(); g.textBaseline = 'middle'; const y = via ? H * .68 : H * .54; if (via) { g.fillStyle = via.includes('-P-') ? '#7a3d8c' : '#1f5fbf'; g.fillRect(W * .32, 12, W * .36, H * .26); g.fillStyle = '#fff'; g.font = `700 ${H * .23}px Overpass, sans-serif`; g.textAlign = 'center'; g.fillText(via, W / 2, 13 + H * .14); } g.fillStyle = '#15171a'; g.font = `700 ${via ? H * .4 : H * .5}px Overpass, sans-serif`; g.textAlign = der ? 'left' : 'right'; g.fillText(t, der ? 24 : W - 24, y, W - punta - 110); g.textAlign = der ? 'right' : 'left'; g.fillText(km, der ? W - punta - 4 : punta + 4, y); });
        mat.alphaTest = .5; const b = new THREE.Mesh(new THREE.PlaneGeometry(L, h), mat), d = new THREE.Mesh(new THREE.PlaneGeometry(L - .3, h - .02), new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: .6 })), y = alto - h / 2 - i * (h + .03); b.position.set(...o.punto([0, y, .01])); b.rotation.y = fi; d.position.set(...o.punto([der ? -.1 : .1, y, .005])); d.rotation.y = fi + Math.PI; b.castShadow = true; grupo.add(b, d); }); continue; }
    if (panel) { const n = flechas || 4, W = flechas ? n * .36 + .1 : 1.95; o.caja('lisa', 0, .95, 0, W, .55, .06, 0x1c4f9c); o.caja('lisa', 0, .95, -.035, W, .55, .012, 0x8b9094); for (const x of flechas ? Array.from({ length: n }, (_, k) => (k - n / 2) * .36 + .01) : [-.86, -.42, .02, .46]) { const g = tipo === 'flechas' ? -1 : 1, t = l => { const q = l.map(([a, b]) => [g * a, b, .035]); return g > 0 ? q : q.reverse(); }; o.poli('lisa', t([[x, 1.225], [x + .2, 1.02], [x + .36, 1.02], [x + .16, 1.225]]), 0xf4f5f3); o.poli('lisa', t([[x + .16, 1.225], [x + .36, 1.43], [x + .2, 1.43], [x, 1.225]]), 0xf4f5f3); } continue; } // las flechas miran hacia el interior de la curva; «flechas» es el panel del otro lado de la calzada, vuelto hacia el que llega por el suyo
    if (tipo === 'espejo') { o.torno('lisa', 0, 0, -.05, [[.035, 0], [.035, 3]], 0x9aa0a4, 6); o.caja('lisa', 0, 2.35, 0, .78, .58, .05, 0xc8452c); o.caja('vidrio', 0, 2.41, .02, .66, .46, .05, [7, 8.5, 10]); continue; }
    if (tipo === 'redondo') { const R = (r, z, g) => Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10 * g; return [Math.cos(a) * r, 2.5 + Math.sin(a) * r, z]; }); o.poli('lisa', R(.36, .12, 1), 0xe4e3dd); o.poli('lisa', R(.36, .1, -1), 0xc9c8c2); o.poli('vidrio', R(.31, .13, 1), [7, 8.5, 10]); o.caja('lisa', 0, 2.46, .05, .05, .06, .14, 0x9aa0a4); continue; } // espejo cogido a una farola
    if (tipo.includes(' ')) { for (const x of [-.8, .8]) o.caja('lisa', x, -.2, -.05, .09, 2.1, .09, 0x4a3424); if (!grupo) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, .7, .06), cartel(512, 190, (g, w, h) => { g.fillStyle = '#4a2f1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0b23c'; g.font = '800 72px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; tipo.split(' ').forEach((l, i, a) => g.fillText(l, w / 2, h * (i + .5) / a.length + 5, w - 30)); })); b.position.set(...o.punto([0, 1.5, 0])); b.rotation.y = fi; b.castShadow = true; grupo.add(b); continue; } // rótulo de madera: una palabra por línea
    if (tipo === 'obra') { for (const x of [-1.3, 1.3]) o.caja('lisa', x, 0, -.04, .09, 3.1, .09, 0x9aa0a4); if (!grupo) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(3, 1.7, .05), cartel(512, 290, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3f94'; g.fillRect(0, 0, w, 62); g.fillRect(22, 200, 100, 66); g.fillStyle = '#f2c81e'; for (let k = 0; k < 12; k++) g.fillRect(70 + Math.cos(k * .5236) * 22, 231 + Math.sin(k * .5236) * 22, 5, 5); g.fillStyle = '#8b8f92'; for (let k = 0; k < 4; k++) g.fillRect(28, 88 + k * 24, 440 - k * 70, 10); })); b.position.set(...o.punto([0, 2.2, 0])); b.rotation.y = fi; b.castShadow = true; grupo.add(b); continue; }
    if (tipo === 'anuncio') { for (const x of [-1.2, 1.2]) o.caja('lisa', x, 0, 0, .1, 2.2, .1, 0x8f8a7c); o.caja('lisa', 0, 1.7, 0, 3, 1.7, .08, 0xd9b23a); o.caja('lisa', 0, 2.5, .01, 2.4, .3, .1, 0x5a4a2a); o.caja('lisa', 0, 2, .01, 1.8, .2, .1, 0x5a4a2a); continue; }
    if (!grupo) continue; const aviso = ['peligro', 'estrecha', 'curvas', 'ciervo', 'ceda'].includes(tipo), disco = tipo !== 'paso' && !aviso, g = aviso ? triangulo() : disco ? new THREE.CylinderGeometry(.33, .33, .04, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2) : new THREE.BoxGeometry(.62, .62, .04), c = cartel(128, 128, cara[tipo]), dorso = (disco || aviso) && new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: .6 }), b = new THREE.Mesh(g, disco ? [dorso, c, dorso] : aviso ? [c, dorso] : c); b.position.set(...o.punto([0, 2.5, 0])); b.rotation.set(0, fi, tipo === 'ceda' ? Math.PI : 0); b.castShadow = true; grupo.add(b); // el ceda, con la punta abajo
  }
}

// Toda la obra de las calles, sin nada que necesite un navegador, para dejarla hecha (tools/calles.mjs)
export function levantar(m) { const o = new Obra(); for (const K of m.calles) crearCalle(m, K, o, null, []); return o.lotes(); }
// Devuelve los árboles, coches y setos, que se recortan aparte (recorte.js). `hechas`: los lotes de calles.bin, si se han podido traer
export function crearCalles(m, grupo, hojas, ruido, hechas) {
  if (!m.calles.length) return [];
  const S = (x) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .45, ...x }), M = (x) => perforable(S(x)), // S, los suelos: nunca tapan el coche
    P = (x, n, sucio) => perforable(posar(deMuro(S(metros(x, n)), ruido, n, sucio), .3, .7)), F = (t, sucio) => perforable(posar(deFoto(deMuro(S(foto(t, LADO[t])), ruido, LADO[t], sucio), t), .3, .7)), metros = (x, n) => { for (const t of Object.values(x)) t.repeat.set(1 / n, 1 / n); return x; };
  const mats = { lisa: M({}), piedra: F('piedra', .8), laja: F('laja', .8), seca: perforable(nucleo(deFoto(S(foto('seca', LADO.seca)), 'seca'))), sillar: F('sillar', .8), ladrillo: P(ladrillo(), 1.6, .8),
    revoco: F('revoco', .6), aplacado: P(aplacado(), 2.4), lama: M({ ...metros(lama(), .4), roughness: .7 }), teja: perforable(deFoto(S({ ...foto('pizarra', ...LADO.pizarra), roughness: .75, envMapIntensity: .6, side: THREE.DoubleSide }), 'pizarra')), vidrio: M({ color: 0x1b2328, roughness: .06, metalness: .1, envMapIntensity: 1.5 }), luz: M({ emissive: 0xffe6b0, emissiveIntensity: .35 }), asfalto: deFirme(S({}), ruido), acera: S({ ...metros(losas(), 2.4) }), cemento: deFirme(S({}), ruido, 'cemento'), tierra: deFirme(S({ roughness: 1 }), ruido, 'tierra'), pista: S({ vertexColors: false, color: 0x4f7f5a }) };
  mats.menuda = mats.lisa; const o = hechas ? new Replanteo() : new Obra(), matas = []; for (const K of m.calles) crearCalle(m, K, o, grupo, matas, ruido); mallas(hechas || o.lotes(), mats, grupo);
  const autos = m.calles.flatMap(K => K.coches.map((c, i) => ({ ...c, tipo: c.tipo ?? (i * 7 + 1) % 3 }))); return [new Piedras(grupo, m, ruido), ...coches(grupo, autos), ...arboles(grupo, hojas, m.calles.flatMap(K => K.arboles)), ...(matas.length ? setos(grupo, hojas, matas) : [])];
}
function crearCalle(m, K, o, grupo, matas, ruido) {
  const { D, v } = K, r = azar(5), setos = Object.assign([], { rojas: [] });
  for (const e of K.casas) {
    edificio(o, m, e, r); if (!grupo) continue;
    const M = e.letreros && (e.techo || e.borde) && medida(e).muros[0]; if (M) { const x = (M.a[0] + M.b[0]) / 2, z = (M.a[1] + M.b[1]) / 2; o.origen(x, m.altura(x + M.f[0] * .5, z + M.f[1] * .5), z, Math.atan2(M.f[0], M.f[1])); } // letreros: texto, sitio, medidas, colores, lo que sale de la pared y, si va de canto, el giro; en una casa medida, desde el centro de su fachada
    for (const [t, x, y, w, h, fondo, tinta, fuera = .06, giro = 0] of e.letreros || []) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), cartel(512, 512 * h / w | 0, (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; let q = H * .62; do { g.font = `700 ${q}px Overpass, sans-serif`; q *= .94; } while (g.measureText(t).width > W * .9); g.fillText(t, W / 2, H * .54); })); b.position.set(...o.punto([x, y, M ? fuera : e.fondo / 2 + .3])); b.rotation.y = (M ? Math.atan2(M.f[0], M.f[1]) : e.fi) + giro; b.castShadow = true; grupo.add(b); }
    if (e.rotulo) { const w = e.ancho - .8, b = new THREE.Mesh(new THREE.BoxGeometry(w, .42, .04), cartel(1024, 1024 * .42 / w | 0, (g, W, H) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, W, H); g.fillStyle = '#f3efe2'; g.font = `700 ${H * .7}px Overpass, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.rotulo, W / 2, H / 2 + 4); })); b.position.set(...o.punto([0, 2.28, e.fondo / 2 + (e.vuelo ?? 1.7) + .02])); b.rotation.y = e.fi; grupo.add(b); }
  }
  if (!o.hecha) { D.firmes.forEach((f, i) => solado(o, m, v, f, K.abre[i])); for (const c of K.sendas) calleja(o, m, c); if (K.atajo) atajo(o, m, K.atajo); for (const [t, ...x] of D.piezas) PIEZAS[t](o, m, ...x); }
  for (const c of K.cierres) cierre(o, m, v, c, setos);
  if (D.barandilla && !o.hecha) for (const [a, b] of v.puentes) for (const l of [-1, 1]) for (let s = a - 8; s < b + 6; s += 2) { if (m.margen?.cortes?.some(([p, q, k]) => k === l && s >= p && s <= q)) continue; const t = tablero(v, Math.round(s / v.paso)) - .08, p = m.punto(v, s, l * t, {}), q = m.punto(v, s + 2, l * t, {}); o.origen((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, -Math.atan2(q.z - p.z, q.x - p.x)); for (const y of [.55, 1.12]) o.caja('lisa', 0, y, 0, 2.04, .05, .05, D.barandilla); o.caja('lisa', -1, -.1, 0, .07, 1.28, .07, D.barandilla); } // barandilla del puente
  mobiliario(o, grupo, m, K, r); if (!grupo) return;
  marcas(grupo, m, v, D.marcas); if (D.pintura.length) pintura(grupo, m, D.pintura, ruido);
  for (let i = 0; i < setos.length; i += 4) matas.push([...setos.slice(i, i + 4), .33 + r() * .1, .48 + r() * .1, .36]); matas.push(...setos.rojas);
}

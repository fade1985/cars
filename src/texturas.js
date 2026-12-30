// Texturas generadas por código: ruido, muros, pizarra, hojas y señales.
import * as THREE from 'three';
import { azar } from './mundo.js';

export function lienzo(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); return c;
}
export function textura(c, { repetir = true, color = true } = {}) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Pinta un material dos veces: el color y, con `alto`, su altura en grises (negro, la junta). De la altura sale el relieve.
// `alto` nulo: la altura es el propio color, hasta `tope` para que la pintura blanca no sobresalga.
function conRelieve(w, h, pinta, fuerza, { alto = true, tope = 255 } = {}) {
  const c = lienzo(w, h, pinta), map = textura(c), a = (alto ? lienzo(w, h, (g) => pinta(g, w, h, true)) : c).getContext('2d').getImageData(0, 0, w, h).data;
  const H = (x, y) => Math.min(tope, a[(((y + h) % h) * w + (x + w) % w) * 4 + 1]) / 255 * fuerza;
  const n = lienzo(w, h, (g) => { const d = g.createImageData(w, h), q = d.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = H(x - 1, y) - H(x + 1, y), ny = H(x, y + 1) - H(x, y - 1), l = 127.5 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4; q[i] = 127.5 + nx * l; q[i + 1] = 127.5 + ny * l; q[i + 2] = 127.5 + l; q[i + 3] = 255; }
    g.putImageData(d, 0, 0); });
  return { map, normalMap: textura(n, { color: false }) };
}
const gris = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
// Ruido fractal que encaja al repetirse: R grueso, G medio, B grano fino
export function ruido(n = 512) {
  const d = new Uint8Array(n * n * 4), capa = (cel, sem) => {
    const r = azar(sem), g = new Float32Array(cel * cel); for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => { const fx = x / n * cel, fy = y / n * cel, i = fx | 0, j = fy | 0; let t = fx - i, u = fy - j; t = t * t * (3 - 2 * t); u = u * u * (3 - 2 * u); const a = (p, q) => g[(q % cel) * cel + p % cel]; return (a(i, j) * (1 - t) + a(i + 1, j) * t) * (1 - u) + (a(i, j + 1) * (1 - t) + a(i + 1, j + 1) * t) * u; };
  };
  const o = [4, 8, 16, 32, 64, 128, 256].map((c, i) => capa(c, 11 + i));
  const mez = (x, y, a, b) => { let s = 0, w = 0, k = 1; for (let i = a; i < b; i++) { s += o[i](x, y) * k; w += k; k *= .62; } return s / w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const p = (y * n + x) * 4;
    d[p] = 255 * mez(x, y, 0, 5); d[p + 1] = 255 * mez(x, y, 3, 7); d[p + 2] = 255 * mez(x, y, 5, 7); d[p + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
export const piedra = () => conRelieve(512, 256, (g, w, h, alto) => { // muro de granito con ventanas; 8 x 4 m
  const r = azar(9); g.fillStyle = alto ? '#000' : '#7d766b'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) for (let x = -r() * 20; x < w;) { const a = 9 + r() * 17, v = 112 + r() * 60; g.fillStyle = alto ? gris(v) : `rgb(${v},${v * .95 | 0},${v * .85 | 0})`; g.fillRect(x + 1, y + 1, a - 1.6, 7.6); x += a; }
  for (const x of [w * .25, w * .75]) { g.fillStyle = '#b9b2a4'; g.fillRect(x - 34, 72, 68, 96); g.fillStyle = '#5a3d28'; g.fillRect(x - 26, 82, 52, 80); g.fillStyle = '#1d2a33'; g.fillRect(x - 21, 87, 19, 70); g.fillRect(x + 2, 87, 19, 70); }
}, 1.1);
// Muro de piedra sin huecos. Hiladas de alto desigual y piedras de cantos torcidos; encaja por los cuatro lados.
const PIEDRAS = {
  piedra: { filas: [.075, .125], largo: [.09, .30], junta: '#a39c8e', fuerza: 2.2, tonos: [[170, 163, 150], [152, 146, 135], [184, 173, 152], [142, 134, 121], [176, 160, 133], [160, 157, 150]] }, // granito tomado con mortero claro
  laja: { filas: [.030, .085], largo: [.07, .32], junta: '#9b907c', fuerza: 2.6, tonos: [[158, 134, 100], [134, 110, 84], [170, 150, 118], [120, 108, 94], [148, 116, 84], [142, 136, 124], [110, 96, 80], [178, 156, 116]] }, // la de El Puente: lajas pardas y ocres
  seca: { filas: [.035, .095], largo: [.07, .30], junta: '#2b2722', fuerza: 4, tonos: [[134, 126, 114], [112, 105, 94], [150, 139, 120], [98, 93, 85], [152, 132, 104], [122, 126, 110], [140, 136, 130]] }, // sin mortero, con las juntas en sombra
};
export const mamposteria = (tipo) => { const P = PIEDRAS[tipo], N = matchMedia('(pointer: coarse)').matches ? 512 : 1024; return conRelieve(N, N, (g, w, h, alto) => {
  const r = azar(tipo.length * 7 + 1), k = N / 512; g.fillStyle = alto ? '#000' : P.junta; g.fillRect(0, 0, w, h);
  const filas = []; for (let y = 0; y < 1;) { const a = Math.min(1 - y, P.filas[0] + r() * (P.filas[1] - P.filas[0])); filas.push([y, 1 - y - a < P.filas[0] * .6 ? 1 - y : a]); y += filas.at(-1)[1]; }
  for (const [y, H] of filas) { const ini = r(); for (let x = 0; x < 1;) {
    let a = P.largo[0] + r() * r() * (P.largo[1] - P.largo[0]) + H * .5; if (1 - x - a < P.largo[0]) a = 1 - x; const X = (x + ini) % 1 * w, A = a * w, B = H * h, Y = y * h, j = () => (r() - .5) * Math.min(A, B) * .22, m = 1.6 * k;
    const c = [[X + m + j() * .5, Y + m + j()], [X + A - m + j() * .5, Y + m + j()], [X + A - m + j() * .5, Y + B - m + j()], [X + m + j() * .5, Y + B - m + j()]], t = P.tonos[r() * P.tonos.length | 0], v = .84 + r() * .30, f = Math.min(A, B) * .24, manchas = Array.from({ length: 4 }, () => [r(), r(), r(), r()]);
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (X + dx > w + 4 || X + A + dx < -4 || Y + dy > h + 4 || Y + B + dy < -4) continue;
      const forma = () => { g.beginPath(); for (let i = 0; i < 4; i++) { const [px, py] = c[i], [qx, qy] = c[(i + 3) % 4], [sx, sy] = c[(i + 1) % 4], d0 = Math.hypot(qx - px, qy - py), d1 = Math.hypot(sx - px, sy - py); g[i ? 'lineTo' : 'moveTo'](px + (qx - px) / d0 * f + dx, py + (qy - py) / d0 * f + dy); g.quadraticCurveTo(px + dx, py + dy, px + (sx - px) / d1 * f + dx, py + (sy - py) / d1 * f + dy); } g.closePath(); };
      forma(); if (alto) { g.fillStyle = gris(120 + (v - .84) * 330); g.fill(); g.strokeStyle = 'rgba(40,40,40,.6)'; g.lineWidth = 3 * k; g.stroke(); continue; }
      g.fillStyle = `rgb(${t.map(q => q * v | 0)})`; g.fill(); g.save(); g.clip();
      for (const [mx, my, mr, mt] of manchas) { g.fillStyle = mt < .5 ? 'rgba(40,32,22,.14)' : 'rgba(236,226,206,.13)'; g.beginPath(); g.ellipse(X + dx + mx * A, Y + dy + my * B, (.15 + mr * .3) * A, (.2 + mr * .4) * B, mt, 0, 6.3); g.fill(); }
      forma(); g.strokeStyle = 'rgba(24,18,12,.34)'; g.lineWidth = 3.2 * k; g.stroke(); g.restore(); }
    x += a; } }
  for (let i = 0; i < 9000 * k; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.12)`; g.fillRect(r() * w, r() * h, 2, 2); }
}, P.fuerza); };
// Revoco rugoso, chapado de piedra y lamas (persianas, cierres metálicos y chapa): blancos, porque el tono lo pone cada casa
export const revoco = () => conRelieve(256, 256, (g, w, h) => { const r = azar(29); g.fillStyle = gris(238); g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 200 + r() * 55, a = .8 + r() * 1.6; g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},.5)`; g.fillRect(r() * w, r() * h, a, a); } }, 1.6, { alto: false });
export const aplacado = () => conRelieve(512, 512, (g, w, h, alto) => { const r = azar(33); g.fillStyle = alto ? '#000' : gris(168); g.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) for (let i = -1; i < 4; i++) { const v = 214 + r() * 34; g.fillStyle = alto ? gris(200) : `rgb(${v | 0},${v * .985 | 0},${v * .96 | 0})`; g.fillRect((i + (k % 2) / 2) * w / 4 + 1.2, k * h / 6 + 1.2, w / 4 - 2.4, h / 6 - 2.4); }
  for (let i = 0; i < 5000; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.07)`; g.fillRect(r() * w, r() * h, 2, 2); } }, 1);
export const lama = () => conRelieve(32, 256, (g, w, h, alto) => { for (let i = 0; i < 8; i++) for (let y = 0; y < 32; y++) { const t = y / 32, v = alto ? 255 * Math.sin(Math.min(1, t * 1.12) * 3.14) : t > .9 ? 120 : 214 + 40 * Math.sin(t * 3.14); g.fillStyle = gris(v); g.fillRect(0, i * 32 + y, w, 1); } }, 5);
export const sillares = () => conRelieve(512, 512, (g, w, h, alto) => { // granito labrado con el llagueado claro
  const r = azar(19); g.fillStyle = alto ? '#000' : '#d9d5ca'; g.fillRect(0, 0, w, h); const n = 7, H = h / n;
  for (let k = 0; k < n; k++) for (let x = -r() * 60, fin = x + w; x < fin - 30;) { const a = Math.min(fin - x, 70 + r() * 90), v = 150 + r() * 46, t = r(); for (const d of [0, w]) { g.fillStyle = alto ? gris(v) : `rgb(${v * (1 + t * .06) | 0},${v * .97 | 0},${v * (.95 - t * .12) | 0})`; g.fillRect(x + d + 3, k * H + 3, a - 6, H - 6); } x += a; }
  for (let i = 0; i < 6000; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.fillRect(r() * w, r() * h, 2, 2); }
}, 1);
export const ladrillo = () => conRelieve(256, 256, (g, w, h, alto) => { // blanco: el tono lo pone cada fachada
  const r = azar(16); g.fillStyle = alto ? '#000' : '#b9b4a8'; g.fillRect(0, 0, w, h); for (let k = 0; k < 24; k++) for (let i = -1; i < 7; i++) { const v = 205 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i + (k % 2) / 2) * w / 6 + 1, k * h / 24 + 1, w / 6 - 2, h / 24 - 2); }
}, .7);
export const losas = () => conRelieve(256, 256, (g, w, h, alto) => {
  const r = azar(17); g.fillStyle = alto ? gris(90) : '#8d8a82'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = 158 + r() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 12})`; g.fillRect(i * w / 6 + 1, j * h / 6 + 1, w / 6 - 2, h / 6 - 2); }
  for (let i = 0; i < 2500; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.08)`; g.fillRect(r() * w, r() * h, 2, 2); }
}, 1.2);
export const corteza = () => conRelieve(256, 512, (g, w, h, alto) => { // corteza agrietada a lo largo; clara, porque el tono lo pone cada tronco
  const r = azar(23); g.fillStyle = alto ? gris(40) : gris(120); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i++) { // placas alargadas entre grietas
    const x = r() * w, y = r() * h, a = 7 + r() * 13, l = 22 + r() * 62, v = 168 + r() * 78, k = (r() - .5) * .16;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -40 || x + dx > w + 40 || y + dy < -70 || y + dy > h + 70) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(k); g.fillStyle = alto ? gris(30) : 'rgba(70,66,62,.75)'; g.beginPath(); g.ellipse(0, 0, a / 2 + 2, l / 2 + 2, 0, 0, 6.3); g.fill(); g.fillStyle = gris(v); g.beginPath(); g.ellipse(0, 0, a / 2, l / 2, 0, 0, 6.3); g.fill(); g.restore(); }
  }
  for (let i = 0; i < 5000; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.fillRect(r() * w, r() * h, 1.5, 4); }
}, 2.2);
export const pizarra = () => conRelieve(256, 256, (g, w, h, alto) => {
  const r = azar(3); g.fillStyle = alto ? '#000' : '#3b4148'; g.fillRect(0, 0, w, h);
  for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = (k % 2) * -8; x < w; x += 16) { const v = 58 + r() * 34; if (alto) { const l = g.createLinearGradient(0, y, 0, y + 14); l.addColorStop(0, gris(v)); l.addColorStop(1, gris(v + 110)); g.fillStyle = l; } else g.fillStyle = `rgb(${v},${v + 6 | 0},${v + 14 | 0})`; g.fillRect(x + .7, y, 14.6, 14); } // cada pizarra monta sobre la de abajo
}, 1.3);
// Atlas de follaje 2 x 2: roble, pino, matorral y helecho. Casi gris: el color lo pone cada planta.
export const hojas = () => {
  const N = 512, c = lienzo(N * 2, N * 2, (g) => {
    const r = azar(21), tono = (v, a = [92, 112, 48], b = [186, 204, 104]) => `rgb(${a.map((x, i) => x + (b[i] - x) * v | 0)})`;
    const celda = (i, j, f) => { g.save(); g.beginPath(); g.rect(i * N, j * N, N, N); g.clip(); g.translate((i + .5) * N, (j + .5) * N); f(); g.restore(); };
    const hoja = (x, y, a, l, v, lob) => { // hoja con nervio; lob = lóbulos del borde
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = tono(v); g.beginPath();
      for (let k = 0; k <= 26; k++) { const q = k / 26 * 6.283; g.lineTo(l * .5 + Math.cos(q) * l * .5, Math.sin(q) * l * (.27 + (lob ? .07 * Math.cos(q * 9) : 0)) * (1 - .25 * Math.cos(q))); } g.fill();
      g.strokeStyle = tono(Math.min(1, v + .25)); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore();
    };
    const ramas = (n, largo, paso, tam, lob) => { // ramillas que salen del centro, con hojas a los lados
      for (let i = 0; i < n; i++) {
        let a = i / n * 6.283 + r() * .5, x = 0, y = 0; const L = largo * (.6 + .4 * r());
        for (let d = 0; d < L; d += paso) { const nx = x + Math.cos(a) * paso, ny = y + Math.sin(a) * paso; g.strokeStyle = '#6b5a3c'; g.lineWidth = 3 * (1 - d / L) + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (r() - .5) * .5;
          for (const l of [-1, 1]) hoja(x, y, a + l * (.5 + r() * .8), tam * (.7 + .5 * r()), r() * .55 + .45 * d / L, lob); }
      }
    };
    celda(0, 0, () => { ramas(9, 205, 24, 50, true); ramas(6, 120, 22, 46, true); });
    celda(1, 0, () => { // acículas en penachos
      for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 175, x = Math.cos(a) * d, y = Math.sin(a) * d, v = r();
        for (let k = 0; k < 34; k++) { const b = r() * 6.283, l = 34 + r() * 36; g.strokeStyle = tono(v * .6 + r() * .4, [70, 98, 58], [150, 178, 112]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } } });
    celda(0, 1, () => { ramas(14, 215, 17, 27, false); ramas(9, 130, 16, 25, false); });
    celda(1, 1, () => { // fronda de helecho, de abajo arriba
      const H = 470; g.translate(0, N / 2 - 14); g.strokeStyle = '#7a6a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H); g.stroke();
      for (let k = 0; k < 30; k++) { const y = -30 - k / 30 * (H - 34), l = 205 * Math.pow(1 - k / 30, .8) * Math.min(1, .45 + k / 9);
        for (const s of [-1, 1]) for (let q = 0; q < l; q += 9) { const e = 17 * (1 - q / l) + 4; g.fillStyle = tono(.2 + r() * .7); g.beginPath(); g.ellipse(s * q, y - q * .32, 5, e, s * -.25, 0, 6.3); g.fill(); } } });
  });
  // el color de las hojas se extiende por debajo de lo transparente para que no salgan bordes oscuros
  const g = c.getContext('2d'), d = g.getImageData(0, 0, N * 2, N * 2), q = d.data; for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 8) { q[i] = 128; q[i + 1] = 146; q[i + 2] = 70; q[i + 3] = 1; } g.putImageData(d, 0, 0);
  const t = textura(c, { repetir: false }); t.anisotropy = 4; return t;
};

// Suelos vistos de cerca, 6 x 6 m por repetición: pradera seca y hojarasca. Encajan por los bordes.
function suelo(base, sem, pinta) {
  const n = 1024; return textura(lienzo(n, n, (g) => {
    const r = azar(sem), vuelta = (x, y, m, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -m && x + a < n + m && y + b > -m && y + b < n + m) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) { const R = 30 + r() * 110, v = r(), k = r(); vuelta(r() * n, r() * n, R, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, R), col = v < .5 ? '58,44,26' : '176,150,92'; q.addColorStop(0, `rgba(${col},${.10 + k * .16})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-R, -R, 2 * R, 2 * R); }); }
    pinta(g, r, vuelta, n);
  }));
}
const guijarros = (g, r, vuelta, n, cuantos) => { for (let i = 0; i < cuantos; i++) { const a = 2 + r() * r() * 9, v = 120 + r() * 80, k = r() * 3; vuelta(r() * n, r() * n, 14, () => { g.rotate(k); g.fillStyle = 'rgba(25,18,10,.45)'; g.beginPath(); g.ellipse(1.5, 2, a, a * .7, 0, 0, 6.3); g.fill(); g.fillStyle = `rgb(${v | 0},${v * .95 | 0},${v * .85 | 0})`; g.beginPath(); g.ellipse(0, 0, a, a * .68, 0, 0, 6.3); g.fill(); }); } };
// Jabre, la arena que suelta el granito, con piedras a medio enterrar. Las piedras son lo más claro: terreno.js usa esa claridad como altura para que asomen antes que la arena.
export const roquedo = () => suelo('#74634a', 45, (g, r, vuelta, n) => {
  const mota = (cuantas, tam, tinta) => g.createPattern(lienzo(256, 256, (p) => { for (let i = 0; i < cuantas; i++) { p.fillStyle = tinta(r()); const t = tam * (.6 + r() * .8); p.fillRect(r() * 256, r() * 256, t, t); } }), 'repeat'); // el grano va en un dibujo repetido: punto a punto tardaba demasiado al cargar
  g.fillStyle = mota(1100, 2.8, (v) => `rgba(${70 + v * 120 | 0},${63 + v * 108 | 0},${52 + v * 89 | 0},.38)`); g.fillRect(0, 0, n, n); const grano = mota(3600, 1.6, (v) => v < .4 ? 'rgba(52,48,44,.38)' : 'rgba(224,214,198,.30)');
  guijarros(g, r, vuelta, n, 1000);
  for (let i = 0; i < 190; i++) { // primero los bloques grandes; los pequeños caen encima y entre medias
    const R = i < 16 ? 95 + r() * 75 : i < 60 ? 32 + r() * 42 : 8 + r() ** 2 * 26, a = r() * 6.283, chato = .60 + r() * .38, v = 128 + r() * 42, cal = r() * .07, lados = 5 + r() * 3.4 | 0, borde = Array.from({ length: lados }, () => .72 + r() * .42), gajo = r() * .5, liq = Array.from({ length: 2 + R / 9 | 0 }, () => [r() * 6.283, Math.sqrt(r()) * .8, .05 + r() * .20, r()]), grietas = Array.from({ length: R > 80 ? 3 : R > 40 ? 1 : 0 }, () => [r() * 3.14, (r() - .5) * .9, (r() - .5) * .3]);
    const forma = (k) => { const p = (j) => { const q = (j % lados) / lados * 6.283, d = R * k * borde[j % lados]; return [Math.cos(q) * d, Math.sin(q) * d * chato]; }; g.beginPath(); for (let j = 0; j < lados; j++) { const [x, y] = p(j), [X, Y] = p(j + 1); const f = .14; if (j) g.lineTo(x + (p(j - 1)[0] - x) * f, y + (p(j - 1)[1] - y) * f); else g.moveTo(x, y); g.quadraticCurveTo(x, y, x + (X - x) * f, y + (Y - y) * f); } g.closePath(); }; // bloque anguloso de cantos apenas matados
    vuelta(r() * n, r() * n, R * 1.4, () => { g.rotate(a);
      for (const [k, o] of [[1.14, .20], [1.07, .32], [1.02, .5]]) { g.fillStyle = `rgba(30,22,13,${o})`; forma(k); g.fill(); } // la tierra se hunde alrededor
      const q = g.createRadialGradient(0, 0, R * .2, 0, 0, R); q.addColorStop(0, `rgb(${v + 16 | 0},${(v + 14) * (1 - cal) | 0},${(v + 8) * (1 - cal * 2.4) | 0})`); q.addColorStop(1, `rgb(${v - 26 | 0},${(v - 28) * (1 - cal) | 0},${(v - 33) * (1 - cal * 2.4) | 0})`); g.fillStyle = q; forma(1); g.fill();
      g.save(); forma(1); g.clip();
      g.fillStyle = 'rgba(40,34,28,.26)'; g.fillRect(-R * 1.2, R * chato * gajo, R * 2.4, R); // una cara más hundida
      g.fillStyle = grano; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
      for (const [b, d, t, c] of liq) { g.fillStyle = c < .55 ? 'rgba(150,158,126,.42)' : c < .8 ? 'rgba(66,68,56,.42)' : 'rgba(182,150,62,.45)'; g.beginPath(); g.ellipse(Math.cos(b) * d * R, Math.sin(b) * d * R * chato, t * R, t * R * .7, b, 0, 6.3); g.fill(); }
      for (const [b, d, c] of grietas) { g.save(); g.rotate(b); g.strokeStyle = 'rgba(34,28,22,.75)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-R * 1.2, d * R); g.lineTo(0, (d + c) * R); g.lineTo(R * 1.2, d * R); g.stroke(); g.restore(); }
      g.restore(); });
  }
});
export const pradera = () => suelo('#7d6b41', 41, (g, r, vuelta, n) => {
  guijarros(g, r, vuelta, n, 260); g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { // matas de briznas: verdes abajo, pajizas encima
    const t = i / 5200, x = r() * n, y = r() * n, verde = r() < .52 - t * .25, cu = 3 + r() * 5 | 0, l = []; for (let k = 0; k < cu; k++) l.push([r() * 6.283, 9 + r() * 22, r()]);
    vuelta(x, y, 34, () => { for (const [a, L, v] of l) { g.strokeStyle = verde ? `rgb(${92 + v * 62 | 0},${104 + v * 58 | 0},${38 + v * 30 | 0})` : `rgb(${150 + v * 76 | 0},${126 + v * 68 | 0},${66 + v * 48 | 0})`; g.lineWidth = 1 + v * 1.3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * L * .5, Math.sin(a) * L * .5, Math.cos(a + .35) * L, Math.sin(a + .35) * L); g.stroke(); } });
  }
});
export const hojarasca = () => suelo('#5a4329', 43, (g, r, vuelta, n) => {
  guijarros(g, r, vuelta, n, 120);
  for (let i = 0; i < 6800; i++) { const a = r() * 6.283, L = 7 + r() * 9, v = r(), w = r(); vuelta(r() * n, r() * n, 20, () => { g.rotate(a); g.fillStyle = 'rgba(24,14,6,.35)'; g.beginPath(); g.ellipse(1.5, 2.5, L, L * .45, 0, 0, 6.3); g.fill(); g.fillStyle = w < .14 ? `rgb(${88 + v * 50 | 0},${100 + v * 44 | 0},${40 + v * 24 | 0})` : `rgb(${112 + v * 92 | 0},${76 + v * 72 | 0},${38 + v * 44 | 0})`; g.beginPath(); g.ellipse(0, 0, L, L * .42, 0, 0, 6.3); g.fill(); }); }
});
